import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';

export default function Home() {
  const { t } = useLanguage();
  const specialties = useApi('/api/public/specialties');

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1>{t('home.title')}</h1>
          <p className="lead">{t('home.lead')}</p>
          <div className="cta-row">
            <Link to="/doctors" className="btn btn-gold">{t('home.viewDoctors')}</Link>
            <a href="/api/patients/login" className="btn btn-outline">{t('home.patientSignIn')}</a>
          </div>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">{t('home.specialties')}</h2>
        {specialties.loading && <p className="muted">{t('doctors.loading')}</p>}
        {!specialties.loading && (!specialties.data || specialties.data.length === 0) && (
          <p className="muted">{t('home.specialtiesEmpty')}</p>
        )}
        {specialties.data && specialties.data.length > 0 && (
          <ul className="chip-list">
            {specialties.data.map((item) => (
              <li key={item.id} className="chip">{item.name}</li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
