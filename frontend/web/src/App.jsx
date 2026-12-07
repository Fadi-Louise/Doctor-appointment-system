import { Route, Routes, NavLink } from 'react-router-dom';
import { useLanguage } from './i18n.jsx';
import Home from './pages/Home.jsx';
import Doctors from './pages/Doctors.jsx';
import Booking from './pages/Booking.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AppointmentDetail from './pages/AppointmentDetail.jsx';
import Admin from './pages/Admin.jsx';
import Verify from './pages/Verify.jsx';

export default function App() {
  const { t, lang, toggleLang } = useLanguage();

  return (
    <div className="site">
      <header className="site-header">
        <div className="container nav-bar">
          <NavLink to="/" className="brand">MedSync <span>{lang === 'ar' ? 'مستشفى' : 'Hospital'}</span></NavLink>
          <nav className="nav-links" aria-label={t('nav.toggle')}>
            <NavLink to="/">{t('nav.home')}</NavLink>
            <NavLink to="/doctors">{t('nav.doctors')}</NavLink>
            <NavLink to="/login">{t('nav.signIn')}</NavLink>
            <button type="button" className="lang-toggle" onClick={toggleLang} title={t('lang.switchTitle')}>
              {t('lang.switch')}
            </button>
          </nav>
        </div>
      </header>

      <main className="site-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/book/:slug" element={<Booking />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/appointments/:id" element={<AppointmentDetail />} />
          <Route path="/verify/:token" element={<Verify />} />
          {/* Creator dashboard: intentionally not linked from the navigation */}
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="brand">{t('footer.clinic')}</span>
          <span>&copy; {new Date().getFullYear()} MedSync. {t('footer.rights')}</span>
        </div>
      </footer>
    </div>
  );
}
