import { useEffect, useState } from 'react';
import { Route, Routes, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from './i18n.jsx';
import Home from './pages/Home.jsx';
import Doctors from './pages/Doctors.jsx';
import Departments from './pages/Departments.jsx';
import Services from './pages/Services.jsx';
import Contact from './pages/Contact.jsx';
import News from './pages/News.jsx';
import Conferences from './pages/Conferences.jsx';
import Materials from './pages/Materials.jsx';
import Careers from './pages/Careers.jsx';
import Booking from './pages/Booking.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AppointmentDetail from './pages/AppointmentDetail.jsx';
import Admin from './pages/Admin.jsx';
import SecretaryDashboard from './pages/SecretaryDashboard.jsx';
import Verify from './pages/Verify.jsx';
import Surgery from './pages/Surgery.jsx';
import SurgeryBooking from './pages/SurgeryBooking.jsx';
import { NotificationBar, NotificationBell, NotificationProvider } from './components/Notifications.jsx';
import SiteSearch from './components/SiteSearch.jsx';
import DepartmentDetail from './pages/DepartmentDetail.jsx';
import { HOSPITAL_CONTACT } from './hospitalInfo.js';

const SOCIAL_LINKS = [
  { name: 'X', icon: 'X' },
  { name: 'LinkedIn', icon: 'in' },
  { name: 'Facebook', icon: 'f', href: HOSPITAL_CONTACT.facebookUrl },
  { name: 'WhatsApp', icon: 'wa', href: HOSPITAL_CONTACT.whatsappUrl },
  { name: 'Instagram', icon: '◎' },
  { name: 'YouTube', icon: '▶' },
];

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
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setRole(null);
    setMenuOpen(false);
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
          <nav id="primary-navigation" className={`nav-links${menuOpen ? ' is-open' : ''}`} aria-label={t('nav.toggle')}>
            <NavLink to="/">{t('nav.home')}</NavLink>
            <NavLink to="/doctors">{t('nav.doctors')}</NavLink>
            <NavLink to="/departments">{t('nav.departments')}</NavLink>
            <NavLink to="/services">{t('nav.services')}</NavLink>
            <NavLink to="/surgery">{t('nav.surgery')}</NavLink>
            <NavLink to="/contact">{t('nav.contact')}</NavLink>
            <NavLink to="/news">{t('nav.news')}</NavLink>
            <NavLink to="/conferences">{t('home.content.conferencesTitle')}</NavLink>
            <NavLink to="/materials">{t('home.content.materialsTitle')}</NavLink>
            <NavLink to="/careers">{t('home.content.careersTitle')}</NavLink>
            {role === 'doctor' && <NavLink to="/dashboard">{t('nav.dashboard')}</NavLink>}
            {role === 'secretary' && <NavLink to="/secretary">{t('nav.secretary')}</NavLink>}
            {role === 'admin' && <NavLink to="/admin">{t('nav.admin')}</NavLink>}
            <NotificationBell />
            {role ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={logout}>{t('nav.logout')}</button>
            ) : (
              <NavLink to="/login" className="nav-cta">{t('nav.signIn')}</NavLink>
            )}
          </nav>
          <div className="nav-controls">
            <LanguageSwitch />
            <button
              type="button"
              className="nav-search-toggle"
              aria-label={t('search.open')}
              aria-expanded={searchOpen}
              onClick={() => {
                setMenuOpen(false);
                setSearchOpen((open) => !open);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.8" />
                <path d="m16 16 5 5" />
              </svg>
            </button>
            <button
              type="button"
              className={`nav-menu-toggle${menuOpen ? ' is-open' : ''}`}
              aria-label={menuOpen ? t('nav.closeMenu') : t('nav.menu')}
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => {
                setSearchOpen(false);
                setMenuOpen((open) => !open);
              }}
            >
              <span className="nav-menu-lines" aria-hidden="true"><i /><i /><i /></span>
              <span className="nav-menu-caption">{menuOpen ? t('nav.closeMenu') : t('nav.menu')}</span>
            </button>
          </div>
        </div>
        {searchOpen && <SiteSearch onClose={() => setSearchOpen(false)} />}
      </header>
      <NotificationBar />
      <main className="site-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/doctors" element={<Doctors />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/departments/:specialtyId" element={<DepartmentDetail />} />
          <Route path="/services" element={<Services />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/news" element={<News />} />
          <Route path="/conferences" element={<Conferences />} />
          <Route path="/materials" element={<Materials />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/book/:slug" element={<Booking />} />
          <Route path="/surgery" element={<Surgery />} />
          <Route path="/surgery/:slug" element={<SurgeryBooking />} />
          <Route path="/login" element={<Login />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/appointments/:id" element={<AppointmentDetail />} />
          <Route path="/verify/:token" element={<Verify />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/secretary" element={<SecretaryDashboard />} />
        </Routes>
      </main>

      <footer className="site-footer">
        <div className="container footer-grid">
          <div className="footer-identity">
            <NavLink to="/" className="brand">
              <span className="brand-mark" aria-hidden="true">+</span>
              <span>{t('brand.hospital')}</span>
            </NavLink>
          </div>
          <section className="footer-column">
            <h2>{t('footer.about')}</h2>
            <NavLink to="/departments">{t('nav.departments')}</NavLink>
            <NavLink to="/services">{t('nav.services')}</NavLink>
            <NavLink to="/doctors">{t('nav.doctors')}</NavLink>
          </section>
          <section className="footer-column">
            <h2>{t('footer.explore')}</h2>
            <NavLink to="/news">{t('nav.news')}</NavLink>
            <NavLink to="/conferences">{t('home.content.conferencesTitle')}</NavLink>
            <NavLink to="/materials">{t('home.content.materialsTitle')}</NavLink>
            <NavLink to="/careers">{t('home.content.careersTitle')}</NavLink>
          </section>
          <section className="footer-column">
            <h2>{t('footer.contact')}</h2>
            <NavLink to="/contact">{t('footer.contactUs')}</NavLink>
            <a href={HOSPITAL_CONTACT.phoneHref}><bdi dir="ltr">{t('contact.phone')}</bdi></a>
            <a href={HOSPITAL_CONTACT.directionsUrl} target="_blank" rel="noopener noreferrer">{t('contact.directions')}</a>
            <NavLink to="/doctors">{t('home.bookNow')}</NavLink>
            <NavLink to="/surgery">{t('nav.surgery')}</NavLink>
          </section>
          <section className="footer-column footer-social">
            <h2>{t('footer.follow')}</h2>
            <div className="social-links">
              {SOCIAL_LINKS.map(({ name, icon, href }) => (
                <a
                  key={name}
                  className="social-link"
                  href={href}
                  target={href ? '_blank' : undefined}
                  rel={href ? 'noopener noreferrer' : undefined}
                  aria-label={href ? name : `${name} — ${t('footer.socialPlaceholder')}`}
                  aria-disabled={href ? undefined : 'true'}
                  title={href ? name : t('footer.socialPlaceholder')}
                >
                  {icon}
                </a>
              ))}
            </div>
          </section>
        </div>
        <div className="container footer-bottom">
          <span>&copy; {new Date().getFullYear()} {t('brand.hospital')}. {t('footer.rights')}</span>
        </div>
      </footer>
    </div>
    </NotificationProvider>
  );
}
