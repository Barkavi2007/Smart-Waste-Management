import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Bell, CalendarDays, CheckCircle2, Clock3, Compass, Leaf, LockKeyhole, MapPin, Recycle, Sparkles, Sprout, TreePine, Trophy, Users } from 'lucide-react';
import { api } from './api';
import CollectionJourney from './CollectionJourney';
import { ErrorMessage, Footer, Loading, Navbar, StatusBadge } from './components';
import EcoVisual from './EcoVisual';
import { useLanguage } from './language';

const gardenStages = [
  { key: 'seed', minPoints: 0, minChallenges: 0, Icon: Sprout },
  { key: 'sprout', minPoints: 30, minChallenges: 1, Icon: Sprout },
  { key: 'sapling', minPoints: 75, minChallenges: 3, Icon: TreePine },
  { key: 'tree', minPoints: 150, minChallenges: 5, Icon: TreePine },
];

function distanceKm(from, to) {
  const radians = (value) => (value * Math.PI) / 180;
  const dLat = radians(to.latitude - from.latitude);
  const dLon = radians(to.longitude - from.longitude);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function CitizenDashboard() {
  const { t, language, translateChallenge, translateBadge, translateWasteType, translateStatus, translateReward } = useLanguage();
  const [reports, setReports] = useState([]);
  const [rewards, setRewards] = useState(null);
  const [leaders, setLeaders] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [position, setPosition] = useState(null);
  const [error, setError] = useState('');
  const [busyChallenge, setBusyChallenge] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [reportData, rewardData, leaderboardData, hotspotData, campaignData] = await Promise.all([
        api('/reports/my'),
        api('/rewards/summary'),
        api('/rewards/leaderboard'),
        api('/reports/hotspots'),
        api('/campaigns'),
      ]);
      setReports(reportData);
      setRewards(rewardData);
      setLeaders(leaderboardData);
      setHotspots(hotspotData);
      setCampaigns(campaignData);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => ({
    total: reports.length,
    pending: reports.filter((report) => report.status !== 'Collected').length,
    resolved: reports.filter((report) => report.status === 'Collected').length,
  }), [reports]);

  const schedules = reports
    .filter((report) => report.collectionScheduledFor && new Date(report.collectionScheduledFor) >= new Date())
    .sort((a, b) => new Date(a.collectionScheduledFor) - new Date(b.collectionScheduledFor));
  const notifications = reports.flatMap((report) => (report.statusHistory || []).map((update) => ({
    ...update,
    reportId: report._id,
    area: report.area,
  }))).sort((a, b) => new Date(b.changedAt) - new Date(a.changedAt)).slice(0, 5);

  const nearby = useMemo(() => hotspots.map((spot) => ({
    ...spot,
    distance: position ? distanceKm(position, spot.location) : null,
  })).sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0))
    .filter((spot) => !position || spot.distance <= 50)
    .slice(0, 5), [hotspots, position]);

  function locate() {
    if (!navigator.geolocation) {
      setError(t('error.locationUnsupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setPosition({ latitude: coords.latitude, longitude: coords.longitude }),
      () => setError(t('error.locationDenied')),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function claim(challenge) {
    setBusyChallenge(challenge.key);
    setError('');
    try {
      await api(`/rewards/challenges/${challenge.key}/claim`, { method: 'POST', body: JSON.stringify({}) });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyChallenge('');
    }
  }

  async function joinCampaign(campaign) {
    setError('');
    try {
      await api(`/campaigns/${campaign._id}/join`, { method: 'POST', body: JSON.stringify({}) });
      await load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const locale = { en: 'en-US', ta: 'ta-IN', te: 'te-IN', hi: 'hi-IN' }[language];
  return <><Navbar /><main className="citizen-shell page-shell">
    <header className="citizen-welcome"><div><span className="eyebrow"><Leaf size={14} /> {t('dashboard.welcome')}</span><h1>{t('dashboard.title')}</h1><p>{t('dashboard.intro')}</p></div><EcoVisual variant="recycle" className="citizen-eco-visual" /><Link className="btn primary" to="/report"><MapPin size={17} /> {t('dashboard.reportIssue')}</Link></header>
    <ErrorMessage message={error} />
    {loading ? <Loading /> : <>
      <section className="citizen-stats">
        <article className="citizen-stat"><span className="stat-icon mint"><Recycle size={19} /></span><small>{t('dashboard.totalReports')}</small><b>{stats.total}</b><span>{t('dashboard.submittedByYou')}</span></article>
        <article className="citizen-stat"><span className="stat-icon sun"><Clock3 size={19} /></span><small>{t('dashboard.needsAttention')}</small><b>{stats.pending}</b><span>{t('dashboard.openStatus')}</span></article>
        <article className="citizen-stat"><span className="stat-icon sky"><CheckCircle2 size={19} /></span><small>{t('dashboard.resolved')}</small><b>{stats.resolved}</b><span>{t('dashboard.markedCollected')}</span></article>
        <article className="citizen-stat"><span className="stat-icon coral"><Award size={19} /></span><small>{t('dashboard.ecoPoints')}</small><b>{rewards?.points || 0}</b><span>{t('dashboard.realActions')}</span></article>
      </section>

      <div className="citizen-grid">
        <section className="citizen-panel report-tracking"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.liveTracking')}</span><h2>{t('dashboard.recentReports')}</h2></div><Link to="/my-reports">{t('dashboard.viewAll')}</Link></div>
          {reports.length ? <div className="tracking-list">{reports.slice(0, 4).map((report) => <article key={report._id}>
            <span className="tracking-dot" /><div className="tracking-main"><b>{report.area}</b><span>{report.landmark} · {new Date(report.date).toLocaleDateString(locale)}</span><CollectionJourney report={report} compact /></div><StatusBadge status={report.status} />
          </article>)}</div> : <div className="compact-empty">{t('dashboard.noReports')}</div>}
        </section>
        <section className="citizen-panel schedule-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.collectionUpdates')}</span><h2>{t('dashboard.pickupSchedule')}</h2></div><CalendarDays size={20} /></div>
          {schedules.length ? <div className="schedule-list">{schedules.slice(0, 4).map((report) => <article key={report._id}><CalendarDays size={17} /><div><b>{report.area}</b><span>{new Date(report.collectionScheduledFor).toLocaleString(locale)}</span></div><StatusBadge status={report.status} /></article>)}</div> : <div className="compact-empty"><CalendarDays size={24} /><span>{t('dashboard.noPickup')}</span></div>}
        </section>
      </div>

      <div className="citizen-grid lower-grid">
        <section className="citizen-panel rewards-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.challengesEyebrow')}</span><h2>{t('dashboard.challenges')}</h2></div><Trophy size={21} /></div>
          <div className="challenge-list">{rewards?.challenges.map((item) => { const challenge = translateChallenge(item); return <article key={challenge.key}><div className="challenge-medal"><Sparkles size={17} /></div><div className="challenge-copy"><b>{challenge.title}</b><span>{challenge.description}</span></div><span className="challenge-points">+{challenge.points}</span><button className={`claim-button ${challenge.claimed ? 'claimed' : ''}`} disabled={challenge.claimed || busyChallenge === challenge.key} onClick={() => claim(challenge)}>{challenge.claimed ? t('dashboard.claimed') : busyChallenge === challenge.key ? t('common.saving') : t('dashboard.didIt')}</button></article>})}</div>
          {rewards?.badges.length > 0 && <div className="badge-row"><span>{t('dashboard.badges')}</span>{rewards.badges.map((badge) => <b key={badge}><Award size={14} />{translateBadge(badge)}</b>)}</div>}
        </section>
        <section className="citizen-panel hotspot-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.communityActivity')}</span><h2>{t('dashboard.hotspots')}</h2></div><button className="icon-action" aria-label={t('dashboard.findHotspots')} onClick={locate}><Compass size={18} /></button></div><p className="panel-description">{position ? t('dashboard.closestReports') : t('dashboard.recentHotspots')}</p>
          {nearby.length ? <div className="hotspot-list">{nearby.map((spot) => <article key={spot._id}><MapPin size={17} /><div><b>{spot.area}</b><span>{spot.landmark} · {translateWasteType(spot.wasteType)}</span></div>{spot.distance !== null && <small>{spot.distance < 1 ? `${Math.round(spot.distance * 1000)} m` : `${spot.distance.toFixed(1)} km`}</small>}</article>)}</div> : <div className="compact-empty">{t('dashboard.noHotspots')}</div>}
        </section>
      </div>

      <section className="citizen-panel garden-panel">
        <div className="panel-title"><div><span className="eyebrow">{t('dashboard.ecoPoints')}</span><h2>{t('garden.title')}</h2></div><TreePine size={21} /></div>
        <p className="panel-description">{t('garden.description')}</p>
        <div className="garden-summary">
          <span><Leaf size={16} />{Number.isFinite(rewards?.points) ? rewards.points : '—'} {t('dashboard.ecoPoints')}</span>
          <span><Sparkles size={16} />{Number.isFinite(rewards?.challengeCompletions) ? rewards.challengeCompletions : '—'} {t('garden.challengeCount')}</span>
        </div>
        <div className="garden-grid">
          {gardenStages.map(({ key, minPoints, minChallenges, Icon }) => {
            const hasPoints = Number.isFinite(rewards?.points);
            const hasChallengeCount = Number.isFinite(rewards?.challengeCompletions);
            const unlocked = minPoints === 0 && minChallenges === 0
              || (hasPoints && hasChallengeCount && rewards.points >= minPoints && rewards.challengeCompletions >= minChallenges);
            return <article key={key} className={`garden-plant garden-plant--${key}${unlocked ? ' is-unlocked' : ' is-locked'}`}>
              <div className="garden-plant-visual">{unlocked ? <Icon size={34} aria-hidden="true" /> : <LockKeyhole size={21} aria-hidden="true" />}</div>
              <b>{t(`garden.${key}`)}</b><span className="garden-plant-state">{t(unlocked ? 'garden.unlocked' : 'garden.locked')}</span>
              <small>{t('garden.requirements', { points: minPoints, challenges: minChallenges })}</small>
            </article>;
          })}
        </div>
      </section>

      <section className="citizen-panel notifications-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.statusUpdates')}</span><h2>{t('dashboard.notifications')}</h2></div><Bell size={20} /></div>{notifications.length ? <div className="notification-list">{notifications.map((notice) => <article key={`${notice.reportId}-${notice.changedAt}`}><span className="notification-icon"><Bell size={15} /></span><div><b>{notice.area} · {translateStatus(notice.status)}</b><small>{t('dashboard.notificationText')}</small></div><time>{new Date(notice.changedAt).toLocaleString(locale)}</time></article>)}</div> : <div className="compact-empty">{t('dashboard.noNotifications')}</div>}</section>

      <section className="citizen-panel leaderboard-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.leaderboard')}</span><h2>{t('dashboard.greenLeaders')}</h2></div><Trophy size={20} /></div>{leaders.length ? <div className="leader-list">{leaders.map((leader, index) => <article key={`${leader.name}-${index}`}><span className={`leader-rank rank-${index + 1}`}>{index + 1}</span><b>{leader.name}</b><span>{leader.points} {t('dashboard.ecoPointCount')}</span></article>)}</div> : <div className="compact-empty">{t('dashboard.noLeaders')}</div>}</section>

      <section className="citizen-panel campaign-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.getInvolved')}</span><h2>{t('dashboard.cleanups')}</h2></div><Users size={20} /></div>{campaigns.length ? <div className="campaign-grid">{campaigns.map((campaign) => <article key={campaign._id}><span className="campaign-date">{new Date(campaign.startsAt).toLocaleDateString(locale, { month: 'short', day: 'numeric' })}</span><div><b>{campaign.title}</b><p>{campaign.description}</p><small><MapPin size={13} />{campaign.location}</small><small><Users size={13} />{campaign.attendees.length} / {campaign.maxParticipants} {t('dashboard.participants')}</small></div><button className={`claim-button ${campaign.joined ? 'claimed' : ''}`} disabled={campaign.joined || campaign.attendees.length >= campaign.maxParticipants} onClick={() => joinCampaign(campaign)}>{campaign.joined ? t('dashboard.joined') : campaign.attendees.length >= campaign.maxParticipants ? t('dashboard.full') : t('dashboard.join')}</button></article>)}</div> : <div className="compact-empty">{t('dashboard.noCampaigns')}</div>}</section>

      {!!rewards?.history.length && <section className="citizen-panel history-panel"><div className="panel-title"><div><span className="eyebrow">{t('dashboard.yourJourney')}</span><h2>{t('dashboard.rewardHistory')}</h2></div><Bell size={20} /></div><div className="reward-history">{rewards.history.slice(0, 5).map((entry) => <article key={entry._id}><span><Award size={16} /></span><b>{translateReward(entry.description)}</b><small>{new Date(entry.createdAt).toLocaleDateString(locale)}</small><strong>+{entry.points}</strong></article>)}</div></section>}
    </>}
  </main><Footer /></>;
}
