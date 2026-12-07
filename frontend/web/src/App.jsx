import { Route, Routes, NavLink } from 'react-router-dom';
import { useLanguage } from './i18n.jsx';
import Home from './pages/Home.jsx';
import Doctors from './pages/Doctors.jsx';

// Sign-in pages still live in the server-rendered app, so they are plain links
const SIGN_IN_PATH = '/api/patients/login';

export default function App() {
  const { t, lang, toggleLang } = useLanguage();

  return (
    <div className="site">
      <header className="site-header">
        <div className="container nav-bar">
          <NavLink to="/" className="brand">MedSync <span>{lang === 'ar' ? 'عيادة' : 'Clinic'}</span></NavLink>
          <nav className="nav-links" aria-label={t('nav.toggle')}>
            <NavLink to="/">{t('nav.home')}</NavLink>
            <NavLink to="/doctors">{t('nav.doctors')}</NavLink>
            <a href={SIGN_IN_PATH}>{t('nav.signIn')}</a>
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
