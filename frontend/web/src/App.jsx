import { useEffect, useState } from 'react';
import { Route, Routes, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from './i18n.jsx';
import Home from './pages/Home.jsx';
import Doctors from './pages/Doctors.jsx';
import Booking from './pages/Booking.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AppointmentDetail from './pages/AppointmentDetail.jsx';
import Admin from './pages/Admin.jsx';
import Verify from './pages/Verify.jsx';
import Surgery from './pages/Surgery.jsx';
import SurgeryBooking from './pages/SurgeryBooking.jsx';
import { NotificationBar, NotificationBell, NotificationProvider } from './components/Notifications.jsx';

// Reads the signed-in role from the session cookie; null when nobody is signed in
function useSessionRole(pathname) {
  const [role, setRole] = useState(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active) setRole(data?.role ?? null);
      })
      .catch(() => {
        if (active) setRole(null);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  return [role, setRole];
}

function LanguageSwitch() {
  const { t, lang, toggleLang } = useLanguage();
  const on = lang === 'ar';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={t('lang.aria')}
      className={`lang-switch${on ? ' is-on' : ''}`}
      onClick={toggleLang}
    >
      <span className="lang-switch-label">EN</span>
      <span className="lang-switch-label">AR</span>
      <span className="lang-switch-knob" aria-hidden="true" />
    </button>
  );
}

export default function App() {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [role, setRole] = useSessionRole(location.pathname);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setRole(null);
    navigate('/login');
  };

  return (
    <NotificationProvider role={role}>
    <div className="site">
      <header className="site-header">
        <div className="container nav-bar">
          <NavLink to="/" className="brand">
            <span className="brand-mark" aria-hidden="true">+</span>
            <span>{t('brand.hospital')}</span>
          </NavLink>
          <nav className="nav-links" aria-label={t('nav.toggle')}>
            <NavLink to="/">{t('nav.home')}</NavLink>
            <NavLink to="/doctors">{t('nav.doctors')}</NavLink>
            <NavLink to="/surgery">{t('nav.surgery')}</NavLink>
            {role === 'doctor' && <NavLink to="/dashboard">{t('nav.dashboard')}</NavLink>}
            {role === 'admin' && <NavLink to="/admin">{t('nav.admin')}</NavLink>}
            <NotificationBell />
            {role ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>{t('nav.logout')}</button>
            ) : (
              <NavLink to="/login" className="nav-cta">{t('nav.signIn')}</NavLink>
            )}
            <LanguageSwitch />
          </nav>
        </div>
      </header>
      <NotificationBar />
      <main className="site-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/book/:slug" element={<Booking />} />
          <Route path="/surgery" element={<Surgery />} />
          <Route path="/surgery/:slug" element={<SurgeryBooking />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/appointments/:id" element={<AppointmentDetail />} />
          <Route path="/verify/:token" element={<Verify />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="brand">{t('brand.hospital')}</span>
          <span>&copy; {new Date().getFullYear()} {t('brand.hospital')}. {t('footer.rights')}</span>
        </div>
      </footer>
    </div>
    </NotificationProvider>
  );
}
