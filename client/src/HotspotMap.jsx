import { useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from './language';

const hotspotIcons = Object.fromEntries(['Low', 'Normal', 'High'].map((priority) => [
  priority,
  L.divIcon({
    className: `hotspot-div-icon hotspot-priority-${priority.toLowerCase()}`,
    html: '<span></span>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  }),
]));

export default function HotspotMap({ reports }) {
  const { t, translateWasteType, translatePriority } = useLanguage();
  const points = useMemo(() => reports.filter((report) => Number.isFinite(report.location?.latitude) && Number.isFinite(report.location?.longitude)), [reports]);
  const center = points.length
    ? [points.reduce((sum, report) => sum + report.location.latitude, 0) / points.length, points.reduce((sum, report) => sum + report.location.longitude, 0) / points.length]
    : [20.5937, 78.9629];

  if (!points.length) {
    return <div className="map-empty"><span>⌖</span><b>{t('map.emptyTitle')}</b><small>{t('map.emptyDescription')}</small></div>;
  }

  return <div className="hotspot-map-shell">
    <div className="hotspot-priority-legend" aria-label={t('report.priority')}>
      {['High', 'Normal', 'Low'].map((priority) => <span key={priority}>
        <i className={`hotspot-legend-dot hotspot-legend-dot--${priority.toLowerCase()}`} />
        {translatePriority(priority)}
      </span>)}
    </div>
    <MapContainer center={center} zoom={12} scrollWheelZoom={false} className="hotspot-map">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {points.map((report) => <Marker key={report._id || `${report.area}-${report.location.latitude}-${report.location.longitude}`} position={[report.location.latitude, report.location.longitude]} icon={hotspotIcons[report.priority] || hotspotIcons.Normal}>
        <Popup><b>{report.area}</b><br />{report.landmark || `${report.count} ${t('map.activeReports')}`}<br />{report.wasteType ? `${translateWasteType(report.wasteType)} · ` : ''}{translatePriority(report.priority)} {t('admin.prioritySuffix')}</Popup>
      </Marker>)}
    </MapContainer>
  </div>;
}
