import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { MapPin, Search, ArrowRight, Trash2, Recycle, Construction, Package, Edit, Trash, UserRound, ClipboardCheck, Truck, RefreshCw, Activity, Mail, Clock3, Send } from 'lucide-react';
import { api } from './api';
import { useAuth } from './auth';
import { useLanguage } from './language';
import CollectionJourney from './CollectionJourney';
import { Navbar, Footer, StatusBadge, Loading, ErrorMessage, WasteIcon } from './components';
import EcoVisual from './EcoVisual';
const EcoCity = lazy(() => import('./EcoCity'));

export function Home() {
  const { t } = useLanguage();
  const categories = [
    ['category.household', 'category.household.description', Trash2],
    ['category.plastic', 'category.plastic.description', Recycle],
    ['category.construction', 'category.construction.description', Construction],
    ['category.other', 'category.other.description', Package]
  ];
  return <><Navbar /><main>
    <section className="hero-section"><div className="hero-copy"><span className="eyebrow">{t('hero.eyebrow')}</span><h1>{t('hero.first')}<br />{t('hero.second')}</h1><p>{t('hero.description')}</p><div className="hero-actions"><Link className="btn primary" to="/report"><Trash2 size={18} /> {t('hero.report')}</Link><Link className="btn secondary" to="/my-reports"><Search size={18} /> {t('hero.track')}</Link></div><div className="hero-proof"><span><span className="proof-dot" /> {t('hero.citizen')}</span><span><span className="proof-dot blue" /> {t('hero.cleaner')}</span></div></div><div className="hero-visual"><Suspense fallback={<div className="eco-city-card city-loading"><span className="spinner" />{t('hero.cityLoading')}</div>}><EcoCity /></Suspense></div></section>
    <section id="categories" className="section"><div className="section-heading"><span>{t('categories.eyebrow')}</span><h2>{t('categories.title')}</h2></div><div className="category-grid">{categories.map(([name, desc, Icon]) => <article className="category-card" key={name}><div className="category-icon"><Icon size={26} /></div><h3>{t(name)}</h3><p>{t(desc)}</p></article>)}</div></section>
    <section id="how-it-works" className="section steps-section"><div className="section-heading"><span>{t('steps.eyebrow')}</span><h2>{t('steps.title')}</h2></div><div className="steps-grid">{[['01','steps.identify','steps.identify.description'],['02','steps.report','steps.report.description'],['03','steps.resolve','steps.resolve.description']].map(([n,title,desc]) => <article className="step" key={n}><b>{n}</b><h3>{t(title)}</h3><p>{t(desc)}</p></article>)}</div></section>
    <section className="section awareness-section"><div><span className="eyebrow">{t('home.awareness.eyebrow')}</span><h2>{t('home.awareness.title')}</h2><p>{t('home.awareness.description')}</p><Link className="text-link" to="/register">{t('home.join')} <ArrowRight size={16}/></Link></div><div className="awareness-cards"><article><span>01</span><b>{t('home.tip1.title')}</b><small>{t('home.tip1.body')}</small></article><article><span>02</span><b>{t('home.tip2.title')}</b><small>{t('home.tip2.body')}</small></article><article><span>03</span><b>{t('home.tip3.title')}</b><small>{t('home.tip3.body')}</small></article></div></section>
  </main><Footer /></>;
}

export function InfoPage() {
  const { t } = useLanguage();
  return <><Navbar /><main className="info-page"><div className="info-layout"><div className="info-card"><span className="eyebrow">{t('info.brand')}</span><h1>{t('info.about.title')}</h1><h2>{t('info.about.subtitle')}</h2><p>{t('info.about.body')}</p><Link className="btn primary" to="/report">{t('info.submit')} <ArrowRight size={18} /></Link></div><EcoVisual variant="earth" className="info-eco-visual" /></div></main><Footer /></>;
}

export function HowItWorksPage() {
  const { t } = useLanguage();
  const icons = [UserRound, MapPin, ClipboardCheck, Truck, RefreshCw, Activity];
  return <><Navbar /><main className="workflow-page page-shell">
    <header className="workflow-heading"><span className="eyebrow">{t('workflow.eyebrow')}</span><h1>{t('workflow.title')}</h1><p>{t('workflow.intro')}</p></header>
    <ol className="workflow-list">{icons.map((Icon, index) => {
      const step = index + 1;
      return <li className="workflow-step" key={step}>
        <span className="workflow-number">{String(step).padStart(2, '0')}</span>
        <article><span className="workflow-icon"><Icon size={22} /></span><div><h2>{t(`workflow.step${step}.title`)}</h2><p>{t(`workflow.step${step}.body`)}</p></div></article>
      </li>;
    })}</ol>
    <div className="workflow-cta"><span>{t('workflow.next')}</span><Link className="btn primary" to="/report">{t('info.submit')} <ArrowRight size={17} /></Link></div>
  </main><Footer /></>;
}

export function ContactPage() {
  const { t } = useLanguage();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSending(true);
    try {
      await api('/contact', { method: 'POST', body: JSON.stringify(form) });
      setForm({ name: '', email: '', subject: '', message: '' });
      setSuccess(t('contact.success'));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSending(false);
    }
  }

  return <><Navbar /><main className="contact-page page-shell">
    <header className="contact-heading"><span className="eyebrow">{t('info.contact.title')}</span><h1>{t('contact.title')}</h1><p>{t('contact.intro')}</p></header>
    <div className="contact-layout">
      <form className="form-card contact-form" onSubmit={submit}>
        <ErrorMessage message={error} />
        {success && <div className="alert alert-success" role="status">{success}</div>}
        <div className="form-grid">
          <label>{t('contact.name')}<input name="name" autoComplete="name" required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>{t('contact.email')}<input name="email" type="email" autoComplete="email" required maxLength="254" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
        </div>
        <label>{t('contact.subject')}<input name="subject" required minLength="3" maxLength="120" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} /></label>
        <label>{t('contact.message')}<textarea name="message" required minLength="10" maxLength="3000" value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} /></label>
        <button className="btn primary" disabled={sending}><Send size={16} />{sending ? t('contact.sending') : t('contact.submit')}</button>
      </form>
      <aside className="contact-support">
        <EcoVisual variant="contact" className="contact-eco-visual" />
        <span className="contact-support-icon"><Mail size={21} /></span>
        <h2>{t('contact.supportTitle')}</h2>
        <p>{t('contact.supportBody')}</p>
        <div><Clock3 size={17} /><span>{t('contact.responseInfo')}</span></div>
      </aside>
    </div>
  </main><Footer /></>;
}

export function AuthPage({ register = false }) {
  const [form, setForm] = useState({ name:'', email:'', password:'', confirmPassword:'' });
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);
  const { auth, login } = useAuth(); const navigate = useNavigate();
  const { t } = useLanguage();
  if (auth) return <Navigate to="/" replace />;
  function update(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  async function submit(e) { e.preventDefault(); setError(''); setLoading(true); try { const data = await api(`/auth/${register ? 'register' : 'login'}`, { method:'POST', body:JSON.stringify(form) }); login(data); navigate('/', { replace:true }); } catch (err) { setError(err.message); } finally { setLoading(false); } }
  return <><Navbar /><main className="auth-page"><form className="auth-card" onSubmit={submit}><div className="auth-heading"><div className="brand-mark"><MapPin size={22} /></div><h1>{register ? t('auth.create') : t('auth.welcome')}</h1><p>{register ? t('auth.registerIntro') : t('auth.loginIntro')}</p></div><ErrorMessage message={error} />{register && <label>{t('auth.name')}<input name="name" value={form.name} onChange={update} required /></label>}<label>{t('auth.email')}<input type="email" name="email" value={form.email} onChange={update} required /></label><label>{t('auth.password')}<input type="password" name="password" value={form.password} onChange={update} required /></label>{register && <label>{t('auth.confirm')}<input type="password" name="confirmPassword" value={form.confirmPassword} onChange={update} required /></label>}<button className="btn primary full" disabled={loading}>{loading ? t('auth.wait') : register ? t('auth.create') : t('nav.login')}</button><p className="auth-switch">{register ? t('auth.already') : t('auth.new')} <Link to={register ? '/login' : '/register'}>{register ? t('nav.login') : t('nav.register')}</Link></p></form></main><Footer /></>;
}

export function ReportForm() {
  const { t } = useLanguage();
  const [form, setForm] = useState({ area:'', landmark:'', wasteType:'Household', description:'', priority:'Normal', isAnonymous:false, location:null, photoFile:null });
  const [photoPreview, setPhotoPreview] = useState('');
  const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [loading, setLoading] = useState(false); const navigate = useNavigate();
  function update(e) { setForm({ ...form, [e.target.name]: e.target.value }); }
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);
  function selectPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type)) {
      setError(t('report.error.photoType'));
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(t('report.error.photoSize'));
      event.target.value = '';
      return;
    }
    setError('');
    setPhotoPreview(URL.createObjectURL(file));
    setForm(current => ({ ...current, photoFile: file }));
  }
  function removePhoto() {
    setPhotoPreview('');
    setForm(current => ({ ...current, photoFile: null }));
  }
  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        if (key === 'photoFile' || value === null || value === undefined) return;
        payload.append(key, typeof value === 'object' ? JSON.stringify(value) : String(value));
      });
      if (form.photoFile) payload.append('photo', form.photoFile);
      const created = await api('/reports', { method:'POST', body:payload });
      setSuccess(created.rewardPointsGranted ? t('report.successPoints') : t('report.success'));
      if (!created.rewardPointsGranted) setError(t('report.error.reward'));
      setTimeout(() => navigate('/dashboard'), 800);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  function getLocation() {
    if (!navigator.geolocation) { setError(t('report.error.locationUnsupported')); return; }
    navigator.geolocation.getCurrentPosition(({coords}) => { setForm(current => ({...current, location:{latitude:coords.latitude,longitude:coords.longitude}})); setError(''); }, () => setError(t('report.error.locationDenied')), {timeout:10000});
  }
  return <><Navbar /><main className="page-shell"><div className="page-heading"><div><span className="eyebrow">{t('report.eyebrow')}</span><h1>{t('report.title')}</h1><p>{t('report.description')}</p></div></div><form className="form-card report-form" onSubmit={submit}><ErrorMessage message={error} />{success && <div className="alert alert-success">{success}</div>}<div className="form-grid"><label>{t('report.area')}<input name="area" value={form.area} onChange={update} placeholder={t('report.areaPlaceholder')} required /></label><label>{t('report.landmark')}<input name="landmark" value={form.landmark} onChange={update} placeholder={t('report.landmarkPlaceholder')} required /></label></div><button type="button" className={`location-button ${form.location ? 'located' : ''}`} onClick={getLocation}><MapPin size={16} />{form.location ? t('report.locationAttached') : t('report.location')}{form.location && <small>{form.location.latitude.toFixed(4)}, {form.location.longitude.toFixed(4)}</small>}</button><div className="form-grid"><label>{t('report.category')}<select name="wasteType" value={form.wasteType} onChange={update}><option value="Household">{t('waste.household')}</option><option value="Plastic">{t('waste.plastic')}</option><option value="Construction">{t('waste.construction')}</option><option value="Other">{t('waste.other')}</option></select></label><label>{t('report.priority')}<select name="priority" value={form.priority} onChange={update}><option value="Low">{t('priority.low')}</option><option value="Normal">{t('priority.normal')}</option><option value="High">{t('priority.high')}</option></select></label></div><label>{t('report.details')}<textarea name="description" minLength="10" value={form.description} onChange={update} placeholder={t('report.detailsPlaceholder')} required /></label><label className="photo-upload-label">{t('report.photo')} <span>{t('report.photoInfo')}</span><input type="file" accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp" capture="environment" onChange={selectPhoto} /></label>{photoPreview && <><img className="report-photo-preview" src={photoPreview} alt={t('report.photoPreview')} /><button type="button" className="btn small secondary" onClick={removePhoto}>{t('report.removePhoto')}</button></>}<label className="anonymous-option"><input type="checkbox" checked={form.isAnonymous} onChange={event=>setForm(current=>({...current,isAnonymous:event.target.checked}))} /><span><b>{t('report.anonymous')}</b><small>{t('report.anonymousHelp')}</small></span></label><p className="duplicate-hint">{t('report.duplicateHint')}</p><button className="btn primary" disabled={loading}>{loading ? t('report.submitting') : `${t('report.submit')} · ${t('report.points')}`}</button></form></main><Footer /></>;
}

export function ReportCard({ report, onEdit, onDelete, deleting }) {
  const { t, translateWasteType, language } = useLanguage();
  const locale = { en: 'en-US', ta: 'ta-IN', te: 'te-IN', hi: 'hi-IN' }[language];
  return <article className="report-card"><div className="report-card-top"><div className="report-id">#{report._id.slice(-8).toUpperCase()}</div><StatusBadge status={report.status} /></div><div className="report-details"><h3>{report.area}</h3><p><MapPin size={15} /> {report.landmark}</p><div className="waste-line"><WasteIcon type={report.wasteType} /> <span>{translateWasteType(report.wasteType)} {t('reports.wasteSuffix')}</span></div><p className="description">{report.description}</p><small>{t('reports.reported')} {new Date(report.date).toLocaleDateString(locale)}</small></div><CollectionJourney report={report} />{report.photoUrl && <img className="report-photo-preview" src={report.photoUrl} alt={`${t('report.photoPreview')}: ${report.area}`} loading="lazy" />}{report.status === 'Reported' && <div className="card-actions"><button className="btn small secondary" disabled={deleting} onClick={() => onEdit(report)}><Edit size={15} /> {t('common.edit')}</button><button className="btn small danger" disabled={deleting} onClick={() => onDelete(report)}><Trash size={15} /> {deleting ? t('common.deleting') : t('common.delete')}</button></div>}</article>;
}

export function MyReports() {
  const { t } = useLanguage();
  const [reports,setReports]=useState([]); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState(''); const [editing,setEditing]=useState(null); const [deletingId,setDeletingId]=useState('');
  async function load(){setLoading(true);setError('');try{setReports(await api('/reports/my'))}catch(e){setError(e.message)}finally{setLoading(false)}}
  useEffect(()=>{load()},[]);
  async function remove(report){if(!window.confirm(t('reports.deleteConfirm')))return;setError('');setDeletingId(report._id);try{await api(`/reports/${report._id}`,{method:'DELETE'});setReports(current=>current.filter(item=>item._id!==report._id))}catch(e){setError(e.message)}finally{setDeletingId('')}}
  async function saveEdit(e){e.preventDefault();if(!editing)return;const area=editing.area.trim();const landmark=editing.landmark.trim();const description=editing.description.trim();if(!area||!landmark||!description){setError(t('reports.validation.required'));return}if(area.length>160||landmark.length>160||description.length>2000){setError(t('reports.validation.tooLong'));return}if(description.length<10){setError(t('reports.validation.descriptionShort'));return}setError('');setSaving(true);try{const updated=await api(`/reports/${editing._id}`,{method:'PUT',body:JSON.stringify({area,landmark,wasteType:editing.wasteType,description})});setReports(current=>current.map(item=>item._id===updated._id?updated:item));setEditing(null)}catch(e){setError(e.message)}finally{setSaving(false)}}
  return <><Navbar /><main className="page-shell"><div className="page-heading"><span className="eyebrow">{t('common.citizenDashboard')}</span><h1>{t('reports.title')}</h1><Link className="btn primary" to="/report">{t('common.newReport')}</Link></div><ErrorMessage message={error}/>{loading?<Loading/>:reports.length===0?<div className="empty-state"><Trash2 size={42}/><h3>{t('reports.noneTitle')}</h3><p>{t('reports.noneDescription')}</p><Link className="btn primary" to="/report">{t('common.reportWaste')}</Link></div>:<div className="report-grid">{reports.map(r=><ReportCard key={r._id} report={r} onEdit={report=>{setError('');setEditing({ _id:report._id, area:report.area, landmark:report.landmark, wasteType:report.wasteType, description:report.description })}} onDelete={remove} deleting={deletingId===r._id}/>)}</div>}
  {editing&&<div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-report-heading"><form className="form-card modal" onSubmit={saveEdit}><h2 id="edit-report-heading">{t('reports.editTitle')}</h2><label>{t('report.area')}<input maxLength="160" value={editing.area} onChange={e=>setEditing({...editing,area:e.target.value})} required/></label><label>{t('report.landmark')}<input maxLength="160" value={editing.landmark} onChange={e=>setEditing({...editing,landmark:e.target.value})} required/></label><label>{t('report.category')}<select value={editing.wasteType} onChange={e=>setEditing({...editing,wasteType:e.target.value})}><option value="Household">{t('waste.household')}</option><option value="Plastic">{t('waste.plastic')}</option><option value="Construction">{t('waste.construction')}</option><option value="Other">{t('waste.other')}</option></select></label><label>{t('report.details')}<textarea minLength="10" maxLength="2000" value={editing.description} onChange={e=>setEditing({...editing,description:e.target.value})} required/></label><div className="form-actions"><button type="button" className="btn secondary" disabled={saving} onClick={()=>setEditing(null)}>{t('common.cancel')}</button><button className="btn primary" disabled={saving}>{saving ? t('common.saving') : t('common.save')}</button></div></form></div>}</main><Footer /></>;
}
