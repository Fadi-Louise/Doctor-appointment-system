import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';

export default function News() {
  const { t } = useLanguage();

  return (
    <section className="container section narrow">
      <header className="page-header">
        <p className="eyebrow">{t('news.eyebrow')}</p>
        <h1>{t('news.title')}</h1>
        <p className="lead">{t('news.lead')}</p>
      </header>
      <div className="card information-empty-state">
        <span className="information-empty-icon" aria-hidden="true">✦</span>
        <h2>{t('news.emptyTitle')}</h2>
        <p className="muted">{t('news.emptyLead')}</p>
        <Link to="/" className="btn btn-secondary">{t('news.backHome')}</Link>
      </div>
    </section>
  );
}
