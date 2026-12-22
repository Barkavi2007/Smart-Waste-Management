import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MapPin, Recycle, TreePine, Truck } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { useLanguage } from './language';

const priorityWeight = { Low: 1, Normal: 2, High: 3 };
const hotspotColor = { Low: 0x4d9bb5, Normal: 0xe2ad4e, High: 0xe16a55 };
const emptyReports = [];

function groupHotspots(reports) {
  const grouped = new Map();
  reports.forEach((report) => {
    const latitude = report.location.latitude;
    const longitude = report.location.longitude;
    const key = `${report.area}:${latitude.toFixed(5)}:${longitude.toFixed(5)}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.count += 1;
      if ((priorityWeight[report.priority] || 0) > (priorityWeight[existing.priority] || 0)) {
        existing.priority = report.priority;
      }
    } else {
      grouped.set(key, { ...report, _id: key, count: 1 });
    }
  });
  return [...grouped.values()];
}

function projectHotspots(hotspots) {
  if (!hotspots.length) return [];
  const latitudes = hotspots.map((spot) => spot.location.latitude);
  const longitudes = hotspots.map((spot) => spot.location.longitude);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const latitudeRange = maxLatitude - minLatitude || 1;
  const longitudeRange = maxLongitude - minLongitude || 1;
  return hotspots.slice(0, 40).map((spot) => ({
    ...spot,
    scenePosition: [
      ((spot.location.longitude - minLongitude) / longitudeRange) * 7 - 3.5,
      0,
      2.7 - ((spot.location.latitude - minLatitude) / latitudeRange) * 5.4,
    ],
  }));
}

function buildTree(group, x, z, scale = 1) {
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08 * scale, 0.11 * scale, 0.65 * scale, 7),
    new THREE.MeshStandardMaterial({ color: 0x8e613b }),
  );
  trunk.position.set(x, 0.35 * scale, z);
  trunk.castShadow = true;
  group.add(trunk);
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.43 * scale, 1),
    new THREE.MeshStandardMaterial({ color: 0x16a36e, roughness: 0.85 }),
  );
  crown.position.set(x, 0.92 * scale, z);
  crown.castShadow = true;
  group.add(crown);
}

function buildBuilding(group, x, z, width, depth, height, color) {
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial({ color, roughness: 0.78 }),
  );
  building.position.set(x, height / 2, z);
  building.castShadow = true;
  building.receiveShadow = true;
  group.add(building);

  const windows = new THREE.MeshStandardMaterial({ color: 0xa6e5df, emissive: 0x2e7272, emissiveIntensity: 0.12 });
  for (let level = 0; level < Math.floor(height / 0.45); level += 1) {
    for (const side of [-1, 1]) {
      const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.19, 0.035), windows);
      windowMesh.position.set(x + side * width * 0.22, 0.3 + level * 0.45, z + depth / 2 + 0.02);
      group.add(windowMesh);
    }
  }
}

function canRender3d() {
  const lowPower = (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 2)
    || (navigator.deviceMemory > 0 && navigator.deviceMemory <= 2)
    || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return Boolean(window.WebGLRenderingContext) && !lowPower;
}

function EcoCityScene({ hotspots, onSelect, onError }) {
  const { t } = useLanguage();
  const hostRef = useRef(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onError();
      return undefined;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(8.6, 8.2, 11);

    scene.add(new THREE.HemisphereLight(0xe8fff2, 0x8dbeab, 2.1));
    const sun = new THREE.DirectionalLight(0xffffff, 3.2);
    sun.position.set(-5, 11, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const world = new THREE.Group();
    scene.add(world);
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xd7f0dd, roughness: 1 }),
    );
    ground.position.y = -0.15;
    ground.receiveShadow = true;
    world.add(ground);

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.04, 8),
      new THREE.MeshStandardMaterial({ color: 0x83cbd0, roughness: 0.9 }),
    );
    road.position.set(0, 0.015, 0);
    world.add(road);

    [
      [-4.3, -3.1, 1.15, 1.1, 2.2, 0xe7dcb8],
      [-2.4, -3.0, 1.25, 1.1, 3.1, 0x87b79b],
      [2.4, -3.0, 1.3, 1.1, 2.6, 0xd5e7d0],
      [4.3, -3.0, 1.0, 1.2, 3.4, 0x96c9b3],
      [-4.25, 2.6, 1.35, 1.2, 2.7, 0xb6d5aa],
      [-2.3, 2.55, 1.2, 1.35, 3.45, 0xead8aa],
      [4.2, 2.5, 1.45, 1.2, 2.9, 0x8db59a],
    ].forEach((building) => buildBuilding(world, ...building));

    [[-4.1, -0.1], [-3.5, 1.1], [-2.7, -0.2], [2.8, 0.1], [4.5, 0.5], [3.4, 1.3], [-4.5, 3.3]]
      .forEach(([x, z], index) => buildTree(world, x, z, index % 2 ? 0.9 : 1.05));

    const station = new THREE.Group();
    const bin = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.56, 0.46),
      new THREE.MeshStandardMaterial({ color: 0x1d8a62, roughness: 0.72 }),
    );
    bin.position.set(-0.31, 0.32, 0);
    bin.castShadow = true;
    station.add(bin);
    const binLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.08, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xe2c979 }),
    );
    binLid.position.set(-0.31, 0.64, 0);
    station.add(binLid);
    const secondBin = bin.clone();
    secondBin.material = new THREE.MeshStandardMaterial({ color: 0x35684d, roughness: 0.76 });
    secondBin.position.x = 0.31;
    station.add(secondBin);
    const secondLid = binLid.clone();
    secondLid.material = new THREE.MeshStandardMaterial({ color: 0xb9d7a4, roughness: 0.78 });
    secondLid.position.x = 0.31;
    station.add(secondLid);
    station.position.set(1.8, 0, 1.8);
    world.add(station);

    const truck = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.55), new THREE.MeshStandardMaterial({ color: 0x287a54, roughness: 0.58, metalness: 0.08 }));
    body.position.y = 0.43;
    body.castShadow = true;
    truck.add(body);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.53), new THREE.MeshStandardMaterial({ color: 0xf1e3ba, roughness: 0.48 }));
    cabin.position.set(0.42, 0.82, 0);
    truck.add(cabin);
    [-0.32, 0.43].forEach((x) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0x31534a }));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(x, 0.19, 0.29);
      truck.add(wheel);
      const farWheel = wheel.clone();
      farWheel.position.z = -0.29;
      truck.add(farWheel);
    });
    truck.position.set(2.6, 0, -0.6);
    world.add(truck);

    const markerGeometry = new THREE.SphereGeometry(0.19, 12, 10);
    const markerMaterials = Object.fromEntries(Object.entries(hotspotColor).map(([priority, color]) => [
      priority,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.3, roughness: 0.4 }),
    ]));
    const markers = hotspots.map((hotspot) => {
      const marker = new THREE.Mesh(markerGeometry, markerMaterials[hotspot.priority] || markerMaterials.Normal);
      marker.position.set(...hotspot.scenePosition);
      marker.position.y = 0.25;
      marker.userData.hotspotId = hotspot._id;
      world.add(marker);
      return marker;
    });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 11;
    controls.maxDistance = 18;
    controls.minPolarAngle = Math.PI / 3.6;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.45;
    controls.target.set(0, 0.7, 0);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    function handleClick(event) {
      const bounds = renderer.domElement.getBoundingClientRect();
      pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(markers, false)[0];
      if (hit) onSelect(hit.object.userData.hotspotId);
    }
    renderer.domElement.addEventListener('pointerup', handleClick);

    let frameId;
    function resize() {
      const { width, height } = host.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const startTime = performance.now();
    function animate() {
      frameId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) / 1000;
      truck.position.x = 2.6 + Math.sin(elapsed * 0.34) * 0.7;
      markers.forEach((marker, index) => {
        marker.position.y = 0.25 + Math.sin(elapsed * 1.4 + index) * 0.1;
      });
      controls.update();
      renderer.render(scene, camera);
    }
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      renderer.domElement.removeEventListener('pointerup', handleClick);
      controls.dispose();
      scene.traverse((object) => {
        if (object.geometry) object.geometry.dispose();
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => material.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [hotspots, onError, onSelect]);

  return <div className="city-canvas" ref={hostRef} aria-label={t('eco.canvas')} />;
}

export default function EcoCity() {
  const { t, translatePriority } = useLanguage();
  const { auth } = useAuth();
  const token = auth?.token;
  const [hotspotResult, setHotspotResult] = useState(null);
  const [selection, setSelection] = useState({ token: null, id: '' });
  const [failed, setFailed] = useState(() => !canRender3d());
  const handleError = useCallback(() => setFailed(true), []);
  useEffect(() => {
    let active = true;
    if (!token) return undefined;
    api('/reports/hotspots')
      .then((data) => { if (active) setHotspotResult({ token, reports: data, error: false }); })
      .catch(() => { if (active) setHotspotResult({ token, reports: [], error: true }); });
    return () => { active = false; };
  }, [token]);

  const hasCurrentResult = Boolean(token && hotspotResult?.token === token);
  const reports = hasCurrentResult ? hotspotResult.reports : emptyReports;
  const loadingHotspots = Boolean(token && !hasCurrentResult);
  const hotspotError = Boolean(hasCurrentResult && hotspotResult.error);
  const selected = selection.token === token ? selection.id : '';
  const hotspots = useMemo(() => projectHotspots(groupHotspots(
    reports.filter((report) => Number.isFinite(report.location?.latitude) && Number.isFinite(report.location?.longitude)),
  )), [reports]);
  const active = hotspots.find((hotspot) => hotspot._id === selected);
  const handleSelect = useCallback((id) => setSelection({ token: token || null, id }), [token]);
  const markerMessage = !token
    ? t('eco.signInForHotspots')
    : hotspotError
      ? t('eco.hotspotError')
      : loadingHotspots
        ? t('common.loading')
        : t('eco.noHotspots');

  return (
    <div className="eco-city-card">
      <div className="eco-city-heading">
        <span className="city-live-dot" />
        <span>{t('eco.motion')}</span>
        <span className="city-drag-hint">{t('eco.drag')}</span>
      </div>
      {failed ? (
        <div className="city-fallback" role="img" aria-label={t('eco.illustration')}>
          <div className="fallback-sun" />
          <div className="fallback-building tall" /><div className="fallback-building small" /><div className="fallback-building mid" />
          <div className="fallback-park"><TreePine /><TreePine /></div>
          <div className="fallback-truck"><Truck size={30} /></div>
          <div className="fallback-recycle"><Recycle size={23} /></div>
        </div>
      ) : (
        <>
          <EcoCityScene hotspots={hotspots} onSelect={handleSelect} onError={handleError} />
        </>
      )}
      {hotspots.length > 0 ? <>
        <div className="city-marker-list" aria-label={t('eco.explore')}>
          {hotspots.slice(0, 4).map((hotspot) => (
            <button key={hotspot._id} className={selected === hotspot._id ? 'active' : ''} aria-pressed={selected === hotspot._id} onClick={() => handleSelect(hotspot._id)}>
              <span className={`hotspot-chip-dot hotspot-chip-dot--${(hotspot.priority || 'Normal').toLowerCase()}`} />{hotspot.area} · {hotspot.count} {t('map.activeReports')}
            </button>
          ))}
        </div>
        <div className="city-location"><MapPin size={16} /><span>{active ? <><b>{active.area}</b> · {translatePriority(active.priority)} · {active.count} {t('map.activeReports')}</> : t('eco.selectHotspot')}</span></div>
      </> : <div className="city-location"><MapPin size={16} /><span>{markerMessage}</span></div>}
    </div>
  );
}
