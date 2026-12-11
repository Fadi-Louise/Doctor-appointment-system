import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import { specialtyName } from '../localize.js';

export default function Departments() {
  const { t, lang } = useLanguage();
  const specialties = useApi('/api/public/specialties');
  const list = specialties.data ?? [];

  return (
    <section className="container section">
      <header className="page-header">
        <p className="eyebrow">{t('departments.eyebrow')}</p>
        <h1>{t('departments.title')}</h1>
        <p className="lead">{t('departments.lead')}</p>
      </header>

      {specialties.loading && <p className="muted">{t('departments.loading')}</p>}
      {specialties.error && <p className="alert" role="alert">{t('departments.error')}</p>}
      {!specialties.loading && !specialties.error && list.length === 0 && (
        <p className="muted">{t('departments.empty')}</p>
      )}

      <ul className="department-grid">
        {list.map((specialty, index) => (
          <li key={specialty.id}>
            <Link to={`/departments/${encodeURIComponent(specialty.id)}`} className="card department-card">
              <span className="department-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <h2>{specialtyName(specialty, lang)}</h2>
              <p>{t('departments.cardLead')}</p>
              <span className="department-card-action">{t('departments.explore')} <b aria-hidden="true">→</b></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
