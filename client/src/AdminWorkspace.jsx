import { useEffect, useState } from 'react';
import { BarChart3, CalendarClock, CheckCircle2, ClipboardList, Eye, Filter, Mail, MapPin, ShieldCheck, Trash2, Users } from 'lucide-react';
import { api } from './api';
import CollectionJourney from './CollectionJourney';
import { ErrorMessage, Loading, Navbar, StatusBadge } from './components';
import HotspotMap from './HotspotMap';
import { useLanguage } from './language';

function toLocalDateTime(value) {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}

export default function AdminWorkspace() {
  const { t, language, translateStatus, translateWasteType, translatePriority } = useLanguage();
  const [reports, setReports] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [contactMessages, setContactMessages] = useState([]);
  const [campaignForm, setCampaignForm] = useState({ title: '', description: '', location: '', startsAt: '', maxParticipants: 30 });
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [operation, setOperation] = useState(null);
  const [saving, setSaving] = useState(false);

  async function load(status = filter) {
    setLoading(true);
    setError('');
    try {
      const reportPath = status ? `/reports?status=${encodeURIComponent(status)}` : '/reports';
      const [reportData, analyticsData, campaignData, contactData] = await Promise.all([
        api(reportPath),
        api('/reports/admin/analytics'),
        api('/campaigns/admin'),
        api('/contact/admin'),
      ]);
      setReports(reportData);
      setAnalytics(analyticsData);
      setCampaigns(campaignData);
      setContactMessages(contactData);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(filter); }, [filter]);

  async function changeStatus(report, status) {
    setError('');
    try {
      await api(`/reports/${report._id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await load(filter);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function removeReport(report) {
    if (!window.confirm(t('admin.deleteConfirm', { id: report._id.slice(-8).toUpperCase() }))) return;
    setError('');
    try {
      await api(`/reports/${report._id}`, { method: 'DELETE' });
      await load(filter);
      if (detail?._id === report._id) setDetail(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function openDetails(report) {
    setError('');
    try {
      const fullReport = await api(`/reports/${report._id}`);
      setDetail(fullReport);
      setOperation({
        assignedStaff: fullReport.assignedStaff || '',
        collectionScheduledFor: toLocalDateTime(fullReport.collectionScheduledFor),
        verified: Boolean(fullReport.verified),
        afterPhotoData: fullReport.afterPhotoData || '',
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function saveOperations(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...operation,
        collectionScheduledFor: operation.collectionScheduledFor ? new Date(operation.collectionScheduledFor).toISOString() : null,
      };
      const updated = await api(`/reports/${detail._id}/operations`, { method: 'PATCH', body: JSON.stringify(payload) });
      setDetail(updated);
      await load(filter);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function selectAfterPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) {
      setError(t('admin.afterPhotoInvalid'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setOperation((current) => ({ ...current, afterPhotoData: reader.result }));
    reader.onerror = () => setError(t('admin.afterPhotoRead'));
    reader.readAsDataURL(file);
  }

  async function createCampaign(event) {
    event.preventDefault();
    setSavingCampaign(true);
    setError('');
    try {
      await api('/campaigns', {
        method: 'POST',
        body: JSON.stringify({ ...campaignForm, startsAt: new Date(campaignForm.startsAt).toISOString() }),
      });
      setCampaignForm({ title: '', description: '', location: '', startsAt: '', maxParticipants: 30 });
      await load(filter);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSavingCampaign(false);
    }
  }

  async function cancelCampaign(campaign) {
    if (!window.confirm(t('admin.cancelCampaignConfirm', { title: campaign.title }))) return;
    try {
      await api(`/campaigns/${campaign._id}`, { method: 'DELETE' });
      await load(filter);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function completeCampaign(campaign) {
    setError('');
    try {
      await api(`/campaigns/${campaign._id}/complete`, { method: 'PATCH', body: JSON.stringify({}) });
      await load(filter);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function updateContactStatus(message, status) {
    setError('');
    try {
      const updated = await api(`/contact/${message._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setContactMessages((current) => current.map((item) => item._id === updated._id ? updated : item));
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const maxCategory = Math.max(1, ...(analytics?.categories || []).map((item) => item.count));
  const totalReports = analytics?.totalReports || 0;
  const reported = analytics?.reported || 0;
  const inProgress = analytics?.inProgress || 0;
  const collected = analytics?.collected || 0;
  const collectionPercent = totalReports ? Math.round((collected / totalReports) * 100) : 0;
  const areaStats = analytics?.areaStats || [];
  const share = (count) => totalReports ? `${(count / totalReports) * 100}%` : '0%';
  const contactStatusLabel = (status) => t(`contact.status.${{ New: 'new', 'In Progress': 'progress', Resolved: 'resolved' }[status]}`);

  const locale = { en: 'en-US', ta: 'ta-IN', te: 'te-IN', hi: 'hi-IN' }[language];
  return <><Navbar /><div className="admin-layout">
    <main className="admin-main">
      <header className="admin-header"><div><span>{t('admin.operations')}</span><h1>{t('admin.commandCenter')}</h1></div><div className="admin-avatar"><ShieldCheck size={19} /></div></header>
      <ErrorMessage message={error} />

      <section id="overview" className="summary-grid admin-stats">
        <article><span>{t('admin.totalCitizens')}</span><b>{analytics?.totalCitizens ?? '—'}</b><Users size={18} /></article>
        <article className="summary-amber"><span>{t('admin.totalComplaints')}</span><b>{analytics?.totalReports ?? '—'}</b><ClipboardList size={18} /></article>
        <article className="summary-green"><span>{t('admin.pending')}</span><b>{analytics?.pending ?? '—'}</b><CalendarClock size={18} /></article>
        <article className="summary-green"><span>{t('admin.verified')}</span><b>{analytics?.verifiedReports ?? '—'}</b><ShieldCheck size={18} /></article>
        <article className="summary-blue"><span>{t('admin.inProgress')}</span><b>{analytics?.inProgress ?? '—'}</b><CalendarClock size={18} /></article>
        <article className="summary-green"><span>{t('admin.resolved')}</span><b>{analytics?.collected ?? '—'}</b><CheckCircle2 size={18} /></article>
      </section>

      <section className="admin-panel collection-stats">
        <div className="panel-title"><div><span className="eyebrow">{t('admin.liveMongo')}</span><h2>{t('admin.collectionStatistics')}</h2></div><BarChart3 size={20} /></div>
        {analytics ? <>
          <div className="collection-chart" role="img" aria-label={`${t('admin.pending')}: ${reported}, ${t('admin.inProgress')}: ${inProgress}, ${t('admin.resolved')}: ${collected}`}>
            <span className="chart-reported" style={{ width: share(reported) }} />
            <span className="chart-in-progress" style={{ width: share(inProgress) }} />
            <span className="chart-collected" style={{ width: share(collected) }} />
          </div>
          <div className="collection-legend">
            <span><i className="chart-reported" />{t('admin.pending')} <b>{reported}</b></span>
            <span><i className="chart-in-progress" />{t('admin.inProgress')} <b>{inProgress}</b></span>
            <span><i className="chart-collected" />{t('admin.resolved')} <b>{collected}</b></span>
          </div>
          <div className="collection-progress-copy"><span>{t('admin.collectionProgress')}</span><b>{t('admin.progressPercent', { percent: collectionPercent })}</b></div>
          <progress className="collection-progress" value={collected} max={totalReports || 1}>{collectionPercent}%</progress>
          <p className="collection-total">{t('admin.totalComplaints')}: {totalReports}</p>
        </> : <div className="compact-empty">{loading ? t('common.loading') : t('admin.statisticsUnavailable')}</div>}
      </section>

      <section className="admin-panel impact-tracker">
        <div className="panel-title"><div><span className="eyebrow">{t('admin.engagement')}</span><h2>{t('admin.impact')}</h2></div><Users size={20} /></div>
        <div className="impact-grid">
          <article><CheckCircle2 size={19} /><span>{t('admin.resolvedComplaints')}</span><b>{analytics?.collected ?? '—'}</b></article>
          <article><CalendarClock size={19} /><span>{t('admin.completedCampaigns')}</span><b>{analytics?.completedCampaigns ?? '—'}</b></article>
          <article><Users size={19} /><span>{t('admin.communityParticipation')}</span><b>{analytics?.communityParticipants ?? '—'}</b></article>
          <article className="impact-rate"><BarChart3 size={19} /><span>{t('admin.collectionRate')}</span><b>{analytics ? `${collectionPercent}%` : '—'}</b><progress aria-label={t('admin.collectionRate')} value={collected} max={totalReports || 1}>{collectionPercent}%</progress></article>
        </div>
      </section>

      <section className="admin-panel area-performance">
        <div className="panel-title"><div><span className="eyebrow">{t('admin.liveMongo')}</span><h2>{t('admin.areaPerformance')}</h2></div><MapPin size={20} /></div>
        {analytics ? (areaStats.length ? <div className="area-performance-list">{areaStats.map((area) => {
          const areaPercent = area.total ? Math.round((area.collected / area.total) * 100) : 0;
          return <article key={area.area}>
            <div className="area-performance-heading"><div><b>{area.area}</b><span>{area.total} {t('admin.areaReports')}</span></div><strong>{areaPercent}%</strong></div>
            <progress aria-label={`${area.area}: ${areaPercent}% ${t('admin.collectionProgress')}`} value={area.collected} max={area.total || 1}>{areaPercent}%</progress>
            <div className="area-performance-counts">
              <span>{translateStatus('Reported')}: <b>{area.reported}</b></span>
              <span>{translateStatus('In Progress')}: <b>{area.inProgress}</b></span>
              <span>{translateStatus('Collected')}: <b>{area.collected}</b></span>
              <span>{t('admin.verified')}: <b>{area.verified}</b></span>
            </div>
          </article>;
        })}</div> : <div className="compact-empty">{t('admin.noAreaStats')}</div>) : <div className="compact-empty">{loading ? t('common.loading') : t('admin.statisticsUnavailable')}</div>}
      </section>

      <div className="admin-insights">
        <section className="admin-panel category-analytics"><div className="panel-title"><div><span className="eyebrow">{t('admin.liveMongo')}</span><h2>{t('admin.wasteCategories')}</h2></div><BarChart3 size={20} /></div>
          {analytics?.categories?.length ? analytics.categories.map((item) => <div className="category-bar" key={item.category}><div><b>{translateWasteType(item.category)}</b><span>{item.count}</span></div><i><span style={{ width: `${(item.count / maxCategory) * 100}%` }} /></i></div>) : <div className="compact-empty">{t('admin.categoryEmpty')}</div>}
        </section>
        <section id="hotspots" className="admin-panel map-panel"><div className="panel-title"><div><span className="eyebrow">{t('admin.locationReports')}</span><h2>{t('admin.garbageHotspots')}</h2></div><MapPin size={20} /></div><HotspotMap reports={analytics?.hotspots || []} /></section>
      </div>

      <section id="campaigns" className="admin-panel campaign-management"><div className="panel-title"><div><span className="eyebrow">{t('admin.engagement')}</span><h2>{t('admin.campaigns')}</h2></div><Users size={20} /></div>
        <form className="campaign-create-form" onSubmit={createCampaign}><label>{t('admin.campaignTitle')}<input required maxLength="100" value={campaignForm.title} onChange={(event) => setCampaignForm({ ...campaignForm, title: event.target.value })} /></label><label>{t('admin.location')}<input required maxLength="160" value={campaignForm.location} onChange={(event) => setCampaignForm({ ...campaignForm, location: event.target.value })} /></label><label>{t('admin.startsAt')}<input required type="datetime-local" value={campaignForm.startsAt} onChange={(event) => setCampaignForm({ ...campaignForm, startsAt: event.target.value })} /></label><label>{t('admin.participantLimit')}<input required type="number" min="2" max="500" value={campaignForm.maxParticipants} onChange={(event) => setCampaignForm({ ...campaignForm, maxParticipants: Number(event.target.value) })} /></label><label className="campaign-description">{t('common.description')}<textarea required maxLength="500" value={campaignForm.description} onChange={(event) => setCampaignForm({ ...campaignForm, description: event.target.value })} /></label><button className="btn primary" disabled={savingCampaign}>{savingCampaign ? t('admin.publishing') : t('admin.publishCampaign')}</button></form>
        <div className="campaign-admin-list">{campaigns.length ? campaigns.map((campaign) => <article key={campaign._id}><div><b>{campaign.title}</b><span>{new Date(campaign.startsAt).toLocaleString(locale)} · {campaign.location}</span><small>{campaign.attendees.length}/{campaign.maxParticipants} {t('dashboard.joined')} · {campaign.status === 'Completed' ? t('admin.campaignCompleted') : t('admin.campaignScheduled')}</small></div><div className="campaign-admin-actions">{campaign.status !== 'Completed' && <button className="btn small secondary" disabled={new Date(campaign.startsAt) > new Date()} onClick={() => completeCampaign(campaign)}>{t('admin.markComplete')}</button>}<button className="btn small danger" onClick={() => cancelCampaign(campaign)}>{t('admin.cancel')}</button></div></article>) : <div className="compact-empty">{t('admin.noCampaigns')}</div>}</div>
      </section>

      <section id="contacts" className="admin-panel contact-management">
        <div className="panel-title"><div><span className="eyebrow">{t('admin.manageContact')}</span><h2>{t('admin.contactMessages')}</h2></div><Mail size={20} /></div>
        {contactMessages.length ? <div className="contact-message-list">{contactMessages.map((message) => <article key={message._id}>
          <header><div><h3>{message.subject}</h3><span>{message.name} · <a href={`mailto:${message.email}`}>{message.email}</a></span></div><time>{new Date(message.createdAt).toLocaleDateString(locale)}</time></header>
          <p>{message.message}</p>
          <label>{t('admin.status')}<select aria-label={t('contact.updateStatus', { name: message.name })} value={message.status} onChange={(event) => updateContactStatus(message, event.target.value)}>
            <option value="New">{contactStatusLabel('New')}</option><option value="In Progress">{contactStatusLabel('In Progress')}</option><option value="Resolved">{contactStatusLabel('Resolved')}</option>
          </select></label>
        </article>)}</div> : <div className="compact-empty">{t('contact.noMessages')}</div>}
      </section>

      <section id="reports" className="table-card admin-reports"><div className="table-toolbar"><div><span className="eyebrow">{t('admin.operationsQueue')}</span><h2>{t('admin.complaintManagement')}</h2></div><label><Filter size={16} /><select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="">{t('admin.allStatuses')}</option><option value="Reported">{translateStatus('Reported')}</option><option value="In Progress">{translateStatus('In Progress')}</option><option value="Collected">{translateStatus('Collected')}</option></select></label></div>
        {loading ? <Loading /> : <div className="table-wrap"><table><thead><tr><th>{t('admin.report')}</th><th>{t('admin.citizen')}</th><th>{t('common.area')}</th><th>{t('admin.categoryPriority')}</th><th>{t('admin.reported')}</th><th>{t('admin.status')}</th><th>{t('admin.operationsColumn')}</th></tr></thead><tbody>{reports.map((report) => <tr key={report._id}><td>#{report._id.slice(-8).toUpperCase()}</td><td>{report.isAnonymous ? t('admin.anonymous') : report.reportedBy?.name || t('admin.citizenDefault')}</td><td>{report.area}<small className="table-subtext">{report.landmark}</small></td><td>{translateWasteType(report.wasteType)}<small className="table-subtext">{translatePriority(report.priority || 'Normal')} {t('admin.prioritySuffix')}</small></td><td>{new Date(report.date).toLocaleDateString(locale)}</td><td><StatusBadge status={report.status} /></td><td><div className="table-actions"><select aria-label={t('admin.updateStatus', { area: report.area })} value={report.status} onChange={(event) => changeStatus(report, event.target.value)}><option value="Reported">{translateStatus('Reported')}</option><option value="In Progress">{translateStatus('In Progress')}</option><option value="Collected">{translateStatus('Collected')}</option></select><button aria-label={t('admin.viewReport')} onClick={() => openDetails(report)}><Eye size={16} /></button><button aria-label={t('admin.deleteReport')} onClick={() => removeReport(report)}><Trash2 size={16} /></button></div></td></tr>)}</tbody></table>{reports.length === 0 && <div className="empty-state"><Users size={36} /><h3>{t('admin.noReports')}</h3></div>}</div>}
      </section>
    </main>

    {detail && operation && <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={t('admin.details')}><form className="form-card modal admin-detail-modal" onSubmit={saveOperations}>
      <div className="panel-title"><div><span className="eyebrow">{t('admin.details')}</span><h2>#{detail._id.slice(-8).toUpperCase()}</h2></div><StatusBadge status={detail.status} /></div>
      <dl className="details-grid"><dt>{t('admin.citizen')}</dt><dd>{detail.isAnonymous ? t('admin.anonymousSubmission') : detail.reportedBy?.name}</dd><dt>{t('common.area')}</dt><dd>{detail.area}</dd><dt>{t('common.landmark')}</dt><dd>{detail.landmark}</dd><dt>{t('admin.categoryPriorityLabel')}</dt><dd>{translateWasteType(detail.wasteType)} · {translatePriority(detail.priority)}</dd><dt>{t('common.description')}</dt><dd className="wide">{detail.description}</dd><dt>{t('common.verified')}</dt><dd>{detail.verified ? t('common.yes') : t('common.notYet')}</dd></dl>
      <CollectionJourney report={detail} />
      {(detail.photoUrl || detail.photoData || detail.afterPhotoData) && <div className="evidence-grid">{(detail.photoUrl || detail.photoData) && <figure><img src={detail.photoUrl || detail.photoData} alt={t('admin.reportedCondition')} /><figcaption>{t('admin.reportedCondition')}</figcaption></figure>}{detail.afterPhotoData && <figure><img src={detail.afterPhotoData} alt={t('admin.afterPhotoPreview')} /><figcaption>{t('admin.afterCollection')}</figcaption></figure>}</div>}
      <div className="form-grid"><label>{t('admin.assignStaff')}<input maxLength="80" value={operation.assignedStaff} onChange={(event) => setOperation({ ...operation, assignedStaff: event.target.value })} placeholder={t('admin.staffPlaceholder')} /></label><label>{t('admin.collectionSchedule')}<input type="datetime-local" value={operation.collectionScheduledFor} onChange={(event) => setOperation({ ...operation, collectionScheduledFor: event.target.value })} /></label></div>
      <label className="anonymous-option"><input type="checkbox" checked={operation.verified} onChange={(event) => setOperation({ ...operation, verified: event.target.checked })} /><span><b>{t('admin.verify')}</b><small>{t('admin.verifyHelp')}</small></span></label>
      <label className="photo-upload-label">{t('admin.afterPhoto')} <span>{t('admin.afterPhotoInfo')}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectAfterPhoto} /></label>
      {operation.afterPhotoData && <img className="report-photo-preview" src={operation.afterPhotoData} alt={t('admin.afterPhotoPreview')} />}
      <div className="form-actions"><button type="button" className="btn secondary" onClick={() => setDetail(null)}>{t('common.close')}</button><button className="btn primary" disabled={saving}>{saving ? t('admin.saving') : t('admin.saveOperations')}</button></div>
    </form></div>}
  </div></>;
}
