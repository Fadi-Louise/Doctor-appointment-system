import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';

export default function Careers() {
  const { t } = useLanguage();

  return (
    <section className="container section narrow">
      <header className="page-header">
        <p className="eyebrow">{t('careers.eyebrow')}</p>
        <h1>{t('careers.title')}</h1>
        <p className="lead">{t('careers.lead')}</p>
      </header>
      <div className="card information-empty-state">
        <span className="information-empty-icon" aria-hidden="true">✧</span>
        <h2>{t('careers.emptyTitle')}</h2>
        <p className="muted">{t('careers.emptyLead')}</p>
        <Link to="/contact" className="btn btn-secondary">{t('nav.contact')}</Link>
      </div>
    </section>
  );
}
