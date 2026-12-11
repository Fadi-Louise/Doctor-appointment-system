import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';
import { arabicOr, specialtyName } from '../localize.js';
import { SurgeryFacts, localized } from './Surgery.jsx';
import hospitalPhoto from '../assets/medico-surgical-hospital.png';

const FEATURES = [
  { key: 'f1', icon: '⏱' },
  { key: 'f2', icon: '✓' },
  { key: 'f3', icon: '🔒' },
];

const HOSPITAL_TOPICS = ['services', 'team', 'health', 'facilities', 'visitors', 'events'];
const HOSPITAL_CONTENT = [
  { key: 'news', path: '/news' },
  { key: 'conferences', path: '/conferences' },
  { key: 'materials', path: '/materials' },
  { key: 'careers', path: '/careers' },
];

const STEPS = ['step1', 'step2', 'step3'];

export default function Home() {
  const { t, lang } = useLanguage();
  const photos = useApi('/api/public/hospital-photos');
  const doctors = useApi('/api/public/doctors', { refreshIntervalMs: 30000 });
  const surgeries = useApi('/api/public/surgeries', { refreshIntervalMs: 30000 });
  const specialties = useApi('/api/public/specialties', { refreshIntervalMs: 30000 });
  const gallery = photos.data ?? [];
  const displayGallery = gallery.length > 0
    ? gallery
    : [{ id: 'medico-hospital', url: hospitalPhoto, caption: t('home.galleryHospital') }];
  const heroPhoto = gallery[0];
  const doctorList = doctors.data ?? [];
  const specialtyList = specialties.data ?? [];
  const surgeryList = surgeries.data ?? [];
  const surgeryPhoto = gallery[1] ?? gallery[0];
  const surgeryImage = surgeryPhoto?.url || hospitalPhoto;

  return (
    <>
      <section className="hero hero-photo">
        <div className="hero-photo-frame">
          <img className="hero-background-image" src={heroPhoto?.url || hospitalPhoto} alt={heroPhoto?.caption || t('home.photoAlt')} />
        </div>
        <div className="hero-photo-shade" aria-hidden="true" />
        <div className="container hero-content">
          <div className="hero-inner">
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
            <div className="hero-heartbeat" aria-hidden="true">
              <svg viewBox="0 0 720 260">
                <circle className="hero-heartbeat-halo" cx="360" cy="130" r="112" />
                <path className="hero-heartbeat-track" d="M18 130h112l34 0 28-66 32 128 34-88 30 26h46m120 0h248" />
                <path className="hero-heartbeat-flow" d="M18 130h112l34 0 28-66 32 128 34-88 30 26h46m120 0h248" />
                <path className="hero-heartbeat-heart" d="M360 207c-32-27-99-66-99-113 0-35 26-57 58-57 19 0 34 10 41 27 7-17 22-27 41-27 32 0 58 22 58 57 0 47-67 86-99 113Z" />
                <path className="hero-heartbeat-cross" d="M352 91h16v26h26v16h-26v26h-16v-26h-26v-16h26z" />
              </svg>
            </div>
          </div>
        </div>
      </section>

      <section className={`container section home-gallery-section${displayGallery.length === 1 ? ' is-single-photo' : ''}`}>
        <header className="home-gallery-heading">
          <h2 className="section-title">{t('home.gallery')}</h2>
          <p className="section-lead">{t('home.galleryLead')}</p>
        </header>
        <ul className={`gallery-grid${displayGallery.length === 1 ? ' is-single' : ''}`}>
          {displayGallery.map((photo) => (
            <li key={photo.id} className="gallery-item">
              <img src={photo.url} alt={photo.caption || t('home.photoAlt')} loading="lazy" />
              {photo.caption && <span className="gallery-caption">{photo.caption}</span>}
            </li>
          ))}
        </ul>
      </section>

      <section className="container section home-features-section">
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

      <section className="hospital-overview">
        <div className="container section">
          <header className="hospital-overview-heading">
            <p className="hospital-overview-eyebrow">{t('home.overviewEyebrow')}</p>
            <h2 className="section-title">{t('home.overviewTitle')}</h2>
            <p className="section-lead">{t('home.overviewLead')}</p>
          </header>
          <ul className="hospital-topic-grid">
            {HOSPITAL_TOPICS.map((topic, index) => (
              <li key={topic} className="hospital-topic-card">
                <span className="hospital-topic-number" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h3>{t(`home.topic.${topic}Title`)}</h3>
                <p>{t(`home.topic.${topic}Text`)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="hospital-content-band">
        <div className="container section">
          <header className="hospital-overview-heading">
            <p className="hospital-overview-eyebrow">{t('home.contentEyebrow')}</p>
            <h2 className="section-title">{t('home.contentTitle')}</h2>
            <p className="section-lead">{t('home.contentLead')}</p>
          </header>
          <ul className="hospital-content-grid">
            {HOSPITAL_CONTENT.map(({ key, path }, index) => (
              <li key={key}>
                <Link className="hospital-content-card" to={path}>
                  <span className={`hospital-content-number${index % 2 ? ' is-teal' : ''}`} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="hospital-content-copy">
                    <strong>{t(`home.content.${key}Title`)}</strong>
                    <span>{t(`home.content.${key}Text`)}</span>
                    <span className="hospital-content-action">{t('home.contentExplore')} <b aria-hidden="true">→</b></span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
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
            <div className="surgery-feature">
              <div className="surgery-feature-copy">
                <h2 className="section-title on-dark">{t('home.surgeryTitle')}</h2>
                <p className="section-lead on-dark">{t('home.surgeryLead')}</p>
                <Link to="/surgery" className="btn btn-primary">{t('home.surgeryAll')}</Link>
              </div>
              <img className="surgery-photo" src={surgeryImage} alt={surgeryPhoto?.caption || t('home.photoAlt')} loading="lazy" />
            </div>
            <div className="surgery-showcase">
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
            {specialtyList.map((item, index) => (
              <li key={item.id}>
                <Link to={`/departments/${encodeURIComponent(item.id)}`} className="specialty-card">
                  <span className="specialty-card-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <strong>{specialtyName(item, lang)}</strong>
                  <span className="specialty-card-description">{t('departments.cardLead')}</span>
                  <span className="specialty-card-action">{t('departments.explore')} <b aria-hidden="true">→</b></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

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
