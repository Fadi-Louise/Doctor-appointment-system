import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';

export default function Materials() {
  const { t } = useLanguage();

  return (
    <section className="container section narrow">
      <header className="page-header">
        <p className="eyebrow">{t('materials.eyebrow')}</p>
        <h1>{t('materials.title')}</h1>
        <p className="lead">{t('materials.lead')}</p>
      </header>
      <div className="card information-empty-state">
        <span className="information-empty-icon" aria-hidden="true">✧</span>
        <h2>{t('materials.emptyTitle')}</h2>
        <p className="muted">{t('materials.emptyLead')}</p>
        <Link to="/" className="btn btn-secondary">{t('news.backHome')}</Link>
      </div>
    </section>
  );
}
