import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';
import { arabicOr, specialtyName } from '../localize.js';
import { SurgeryFacts, localized } from './Surgery.jsx';

const FEATURES = [
  { key: 'f1', icon: '⏱' },
  { key: 'f2', icon: '✓' },
  { key: 'f3', icon: '🔒' },
];

const STEPS = ['step1', 'step2', 'step3'];

export default function Home() {
  const { t, lang } = useLanguage();
  const photos = useApi('/api/public/hospital-photos');
  const doctors = useApi('/api/public/doctors', { refreshIntervalMs: 30000 });
  const surgeries = useApi('/api/public/surgeries', { refreshIntervalMs: 30000 });
  const specialties = useApi('/api/public/specialties', { refreshIntervalMs: 30000 });
  const gallery = photos.data ?? [];
  const heroPhoto = gallery[0];
  const doctorList = doctors.data ?? [];
  const specialtyList = specialties.data ?? [];
  const surgeryList = surgeries.data ?? [];
  const surgeryPhoto = gallery[1] ?? gallery[0];

  return (
    <>
      <section
        className={`hero${heroPhoto ? ' hero-photo' : ''}`}
        style={heroPhoto ? { backgroundImage: `url("${heroPhoto.url}")` } : undefined}
      >
        <div className="container hero-inner">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1>{t('home.title')}</h1>
          <p className="lead">{t('home.lead')}</p>
          <div className="cta-row">
            <Link to="/doctors" className="btn btn-primary btn-lg">{t('home.viewDoctors')}</Link>
            <Link to="/surgery" className="btn btn-secondary btn-lg">{t('home.surgeryCta')}</Link>
          </div>
          <ul className="hero-stats">
            <li><strong>{doctorList.length}</strong><span>{t('home.statDoctors')}</span></li>
            <li><strong>{specialtyList.length}</strong><span>{t('home.statSpecialties')}</span></li>
            <li><strong>{surgeryList.length}</strong><span>{t('home.statSurgeries')}</span></li>
          </ul>
        </div>
      </section>

      <section className="container section">
        <ul className="feature-grid">
          {FEATURES.map(({ key, icon }) => (
            <li key={key} className="card feature-card">
              <span className="feature-icon" aria-hidden="true">{icon}</span>
              <h3>{t(`home.${key}Title`)}</h3>
              <p className="muted">{t(`home.${key}Text`)}</p>
            </li>
          ))}
        </ul>
      </section>

      {doctorList.length > 0 && (
        <section className="container section">
          <div className="section-head">
            <div>
              <h2 className="section-title">{t('home.doctorsTitle')}</h2>
              <p className="section-lead">{t('home.doctorsLead')}</p>
            </div>
            <Link to="/doctors" className="text-link">{t('home.viewAll')} →</Link>
          </div>
          <div className="doctor-grid">
            {doctorList.slice(0, 3).map((doctor) => (
              <article key={doctor.id} className="card doctor-card">
                <DoctorAvatar doctor={doctor} src={doctor.photo_url} size="lg" />
                <h3>{doctorName(doctor, lang)}</h3>
                {doctor.degrees && <p className="doctor-degrees">{arabicOr(doctor, 'degrees', lang)}</p>}
                <Link to={`/book/${encodeURIComponent(doctor.slug)}`} className="btn btn-primary doctor-card-action">
                  {t('doctors.book')}
                </Link>
              </article>
            ))}
          </div>
        </section>
      )}

      {surgeryList.length > 0 && (
        <section className="surgery-band">
          <div className="container">
            <div className="section-head">
              <div>
                <h2 className="section-title on-dark">{t('home.surgeryTitle')}</h2>
                <p className="section-lead on-dark">{t('home.surgeryLead')}</p>
              </div>
              <Link to="/surgery" className="btn btn-primary">{t('home.surgeryAll')}</Link>
            </div>
            <div className={`surgery-showcase${surgeryPhoto ? ' has-photo' : ''}`}>
              {surgeryPhoto && <img className="surgery-photo" src={surgeryPhoto.url} alt={surgeryPhoto.caption || t('home.photoAlt')} loading="lazy" />}
              <div className="surgery-grid">
                {surgeryList.slice(0, 6).map((surgery) => (
                  <article key={surgery.slug} className="card surgery-card">
                    <span className="surgery-icon" aria-hidden="true">{surgery.icon}</span>
                    <h3>{localized(surgery, 'name', lang)}</h3>
                    <p className="muted">{localized(surgery, 'summary', lang)}</p>
                    <SurgeryFacts surgery={surgery} />
                    <Link to={surgery.doctors.length > 0 ? `/surgery/${encodeURIComponent(surgery.slug)}` : '/surgery'} className="text-link">
                      {t('surgery.details')} →
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
      <section className="steps-band">
        <div className="container">
          <h2 className="section-title on-dark">{t('home.stepsTitle')}</h2>
          <p className="section-lead on-dark">{t('home.stepsLead')}</p>
          <ol className="steps">
            {STEPS.map((step, index) => (
              <li key={step} className="step">
                <span className="step-number">{index + 1}</span>
                <h3>{t(`home.${step}Title`)}</h3>
                <p>{t(`home.${step}Text`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">{t('home.specialties')}</h2>
        {!specialties.loading && specialtyList.length === 0 && (
          <p className="muted">{t('home.specialtiesEmpty')}</p>
        )}
        {specialtyList.length > 0 && (
          <ul className="specialty-grid">
            {specialtyList.map((item) => (
              <li key={item.id} className="card specialty-card">{specialtyName(item, lang)}</li>
            ))}
          </ul>
        )}
      </section>

      {gallery.length > 0 && (
        <section className="container section">
          <h2 className="section-title">{t('home.gallery')}</h2>
          <p className="section-lead">{t('home.galleryLead')}</p>
          <ul className="gallery-grid">
            {gallery.map((photo) => (
              <li key={photo.id} className="gallery-item">
                <img src={photo.url} alt={photo.caption || t('home.photoAlt')} loading="lazy" />
                {photo.caption && <span className="gallery-caption">{photo.caption}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container section">
        <div className="cta-band">
          <div>
            <h2>{t('home.ctaTitle')}</h2>
            <p>{t('home.ctaLead')}</p>
          </div>
          <Link to="/doctors" className="btn btn-primary btn-lg">{t('home.bookNow')}</Link>
        </div>
      </section>
    </>
  );
}
