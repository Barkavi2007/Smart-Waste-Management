
import { Link, NavLink, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  Leaf,
  Menu,
  X,
  Home as HomeIcon,
  Info,
  BookOpen,
  Mail,
  MessageSquare,
  CalendarDays,
  LayoutDashboard,
  Languages,
  LogOut,
  MapPin,
  Trash2,
  Recycle,
  Construction,
  Package
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from './auth';
import { useLanguage } from './language';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { auth, logout } = useAuth();
  const { language, languageOptions, changeLanguage, t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const dashboardPath = auth?.user.role === 'Admin' ? '/admin' : '/dashboard';
  const closeMenu = () => setOpen(false);

  function signOut() {
    logout();
    closeMenu();
    navigate('/login', { replace: true });
  }

  return (
    <>
      <button
        className="sidebar-toggle"
        aria-label={t('nav.toggle')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>
      {open && <button className="sidebar-backdrop" aria-label={t('nav.toggle')} onClick={closeMenu} />}
      <aside className={`app-sidebar${open ? ' open' : ''}`}>
        <Link className="brand sidebar-brand" to="/" onClick={closeMenu}>
          <span className="brand-mark"><Leaf size={23} /></span>
          <span>Smart Waste <b>Management</b></span>
        </Link>
        <nav className="sidebar-links" aria-label={t('footer.navigation')}>
          <NavLink to="/" end onClick={closeMenu}><HomeIcon size={18} />{t('nav.home')}</NavLink>
          <NavLink to="/about" onClick={closeMenu}><Info size={18} />{t('nav.about')}</NavLink>
          <NavLink to="/how-it-works" onClick={closeMenu}><BookOpen size={18} />{t('nav.how')}</NavLink>
          <NavLink to="/contact" onClick={closeMenu}><Mail size={18} />{t('nav.contact')}</NavLink>
          {auth && <NavLink to={dashboardPath} onClick={closeMenu}><LayoutDashboard size={18} />{t('nav.dashboard')}</NavLink>}
          {auth?.user.role === 'Admin' && (
            <div className="sidebar-subnav" aria-label={t('admin.operations')}>
              <a className={location.hash === '#overview' || !location.hash ? 'active' : ''} href="#overview" onClick={closeMenu}><LayoutDashboard size={15} />{t('admin.overview')}</a>
              <a className={location.hash === '#reports' ? 'active' : ''} href="#reports" onClick={closeMenu}><Trash2 size={15} />{t('admin.allReports')}</a>
              <a className={location.hash === '#hotspots' ? 'active' : ''} href="#hotspots" onClick={closeMenu}><MapPin size={15} />{t('admin.hotspots')}</a>
              <a className={location.hash === '#campaigns' ? 'active' : ''} href="#campaigns" onClick={closeMenu}><CalendarDays size={15} />{t('admin.campaigns')}</a>
              <a className={location.hash === '#contacts' ? 'active' : ''} href="#contacts" onClick={closeMenu}><MessageSquare size={15} />{t('admin.contactMessages')}</a>
            </div>
          )}
        </nav>
        <div className="sidebar-bottom">
          <label className="sidebar-language"><Languages size={18} /><span>{t('nav.language')}</span>
            <select className="language-toggle" aria-label={t('nav.language')} value={language} onChange={(event) => changeLanguage(event.target.value)}>
              {languageOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
            </select>
          </label>
          {auth && <button className="sidebar-logout" onClick={signOut}><LogOut size={18} />{t('nav.logout')}</button>}
        </div>
      </aside>
    </>
  );
}

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer>
      <div className="footer-grid">

        <div>
          <div className="brand footer-brand">
            <span className="brand-mark">
              <Leaf size={22} />
            </span>
            <span>Smart Waste <b>Management</b></span>
          </div>

          <p>{t('footer.description')}</p>
        </div>

        <div>
          <h4>{t('footer.navigation')}</h4>
          <Link to="/">{t('nav.home')}</Link>
          <Link to="/about">{t('nav.about')}</Link>
          <Link to="/how-it-works">{t('nav.how')}</Link>
          <Link to="/contact">{t('nav.contact')}</Link>
        </div>

        <div>
          <h4>{t('footer.services')}</h4>
          <span>{t('footer.waste')}</span>
          <span>{t('footer.tracking')}</span>
          <span>{t('footer.collections')}</span>
        </div>

      </div>

      <div className="copyright">
        {t('footer.copyright')}
      </div>
    </footer>
  );
}

export function StatusBadge({ status }) {
  const { translateStatus } = useLanguage();
  return (
    <span className={`status status-${status.toLowerCase().replace(/ /g, '-')}`}>
      {translateStatus(status)}
    </span>
  );
}

export function Loading() {
  const { t } = useLanguage();
  return (
    <div className="loading">
      <span className="spinner" />
      {t('common.loading')}
    </div>
  );
}

export function ErrorMessage({ message }) {
  const { translateError } = useLanguage();
  return message ? (
    <div className="alert alert-error">{translateError(message)}</div>
  ) : null;
}

export function ProtectedRoute({ children }) {
  const { auth } = useAuth();
  return auth ? children : <Navigate to="/login" replace />;
}

export function AdminRoute({ children }) {
  const { auth } = useAuth();

  return auth?.user.role === 'Admin'
    ? children
    : <Navigate to={auth ? '/dashboard' : '/login'} replace />;
}

export function CitizenRoute({ children }) {
  const { auth } = useAuth();

  return auth?.user.role === 'User'
    ? children
    : <Navigate to={auth ? '/admin' : '/login'} replace />;
}

export const wasteIcons = {
  Household: Trash2,
  Plastic: Recycle,
  Construction: Construction,
  Other: Package
};

export function WasteIcon({ type }) {
  const Icon = wasteIcons[type] || Trash2;
  return <Icon size={28} />;
}
