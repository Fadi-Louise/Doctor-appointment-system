import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import { localized, SurgeryFacts } from './Surgery.jsx';

export default function Services() {
  const { t, lang } = useLanguage();
  const surgeries = useApi('/api/public/surgeries');
  const list = surgeries.data ?? [];

  return (
    <section className="container section">
      <header className="page-header">
        <p className="eyebrow">{t('services.eyebrow')}</p>
        <h1>{t('services.title')}</h1>
        <p className="lead">{t('services.lead')}</p>
      </header>

      <div className="service-category-grid">
        <article className="card service-category-card">
          <span className="feature-icon" aria-hidden="true">✚</span>
          <h2>{t('services.consultationsTitle')}</h2>
          <p className="muted">{t('services.consultationsLead')}</p>
          <Link to="/doctors" className="btn btn-primary">{t('services.findDoctor')}</Link>
        </article>
        <article className="card service-category-card">
          <span className="feature-icon" aria-hidden="true">✦</span>
          <h2>{t('services.proceduresTitle')}</h2>
          <p className="muted">{t('services.proceduresLead')}</p>
          <Link to="/surgery" className="btn btn-secondary">{t('services.viewProcedures')}</Link>
        </article>
      </div>

      <div className="section-head service-list-heading">
        <div>
          <h2 className="section-title">{t('services.catalogTitle')}</h2>
          <p className="section-lead">{t('services.catalogLead')}</p>
        </div>
      </div>
      {surgeries.loading && <p className="muted">{t('services.loading')}</p>}
      {surgeries.error && <p className="alert" role="alert">{t('services.error')}</p>}
      {!surgeries.loading && !surgeries.error && list.length === 0 && (
        <p className="muted">{t('services.empty')}</p>
      )}

      <div className="surgery-grid">
        {list.map((surgery) => (
          <article className="card surgery-card service-procedure-card" key={surgery.slug}>
            <span className="surgery-icon" aria-hidden="true">{surgery.icon}</span>
            <h3>{localized(surgery, 'name', lang)}</h3>
            <p className="muted">{localized(surgery, 'summary', lang)}</p>
            <SurgeryFacts surgery={surgery} />
            <Link to={`/surgery/${encodeURIComponent(surgery.slug)}`} className="btn btn-primary">
              {t('services.requestProcedure')}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
