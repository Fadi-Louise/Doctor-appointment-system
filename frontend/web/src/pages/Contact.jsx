import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { HOSPITAL_CONTACT } from '../hospitalInfo.js';

export default function Contact() {
  const { t } = useLanguage();

  return (
    <section className="container section contact-page">
      <header className="page-header">
        <p className="eyebrow">{t('contact.eyebrow')}</p>
        <h1>{t('contact.title')}</h1>
        <p className="lead">{t('contact.lead')}</p>
      </header>
      <div className="contact-grid">
        <article className="card contact-card">
          <span className="contact-card-icon" aria-hidden="true">⌖</span>
          <div>
            <h2>{t('contact.addressTitle')}</h2>
            <p>{t('contact.address')}</p>
            <a className="text-link" href={HOSPITAL_CONTACT.directionsUrl} target="_blank" rel="noopener noreferrer">
              {t('contact.directions')} →
            </a>
          </div>
        </article>
        <article className="card contact-card">
          <span className="contact-card-icon" aria-hidden="true">☎</span>
          <div>
            <h2>{t('contact.phoneTitle')}</h2>
            <p><a href={HOSPITAL_CONTACT.phoneHref}><bdi dir="ltr">{t('contact.phone')}</bdi></a></p>
            <p><a href={HOSPITAL_CONTACT.landlineHref}><bdi dir="ltr">{t('contact.landline')}</bdi></a></p>
          </div>
        </article>
        <article className="card contact-card">
          <span className="contact-card-icon" aria-hidden="true">◉</span>
          <div>
            <h2>{t('contact.whatsappTitle')}</h2>
            <p><bdi dir="ltr">{t('contact.phone')}</bdi></p>
            <a className="text-link" href={HOSPITAL_CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">
              {t('contact.whatsapp')} →
            </a>
          </div>
        </article>
        <article className="card contact-card">
          <span className="contact-card-icon" aria-hidden="true">◷</span>
          <div>
            <h2>{t('contact.hoursTitle')}</h2>
            <p>{t('contact.hours')}</p>
          </div>
        </article>
      </div>
      <div className="contact-actions">
        <Link to="/doctors" className="btn btn-primary">{t('contact.bookAppointment')}</Link>
        <a className="btn btn-secondary" href={HOSPITAL_CONTACT.facebookUrl} target="_blank" rel="noopener noreferrer">
          Facebook
        </a>
      </div>
    </section>
  );
}
