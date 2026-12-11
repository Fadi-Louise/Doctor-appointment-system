import { Link, useParams } from 'react-router-dom';
import { useApi } from '../api.js';
import { useLanguage } from '../i18n.jsx';
import { specialtyName } from '../localize.js';
import { localized } from './Surgery.jsx';

function detailsKey(specialty) {
  const name = String(specialty?.name ?? '').toLocaleLowerCase();
  if (name.includes('cardio')) return 'cardiology';
  if (name.includes('derma')) return 'dermatology';
  if (name.includes('ortho')) return 'orthopedics';
  if (name.includes('general surgery')) return 'generalSurgery';
  if (name.includes('plastic')) return 'plasticSurgery';
  if (name.includes('urology')) return 'urology';
  if (name.includes('radiology')) return 'radiology';
  if (name.includes('ophthalmology')) return 'ophthalmology';
  if (name.includes('otorhinolaryngology') || name.includes('otolaryngology')) return 'ent';
  if (name.includes('neurosurgery')) return 'neurosurgery';
  if (name.includes('intensive care')) return 'intensiveCare';
  if (name.includes('pediatric')) return 'pediatrics';
  return 'general';
}

const SPECIALTY_ICONS = {
  cardiology: '♡',
  dermatology: '✧',
  orthopedics: '⌖',
  generalSurgery: '✚',
  plasticSurgery: '✧',
  urology: '◇',
  radiology: '⌕',
  ophthalmology: '◉',
  ent: '◖',
  neurosurgery: '⌘',
  intensiveCare: '✚',
  pediatrics: '✿',
  general: '✚',
};

export default function DepartmentDetail() {
  const { t, lang } = useLanguage();
  const { specialtyId } = useParams();
  const specialties = useApi('/api/public/specialties');
  const surgeries = useApi('/api/public/surgeries');
  const specialty = (specialties.data ?? []).find((item) => String(item.id) === specialtyId);
  const key = detailsKey(specialty);

  if (specialties.loading) {
    return <section className="container section"><p className="muted">{t('departments.loading')}</p></section>;
  }
  if (specialties.error) {
    return <section className="container section"><p className="alert" role="alert">{t('departments.error')}</p></section>;
  }
  if (!specialty) {
    return (
      <section className="container section">
        <p className="muted">{t('departments.notFound')}</p>
        <Link to="/departments" className="text-link">{t('departments.back')} →</Link>
      </section>
    );
  }

  const procedures = (surgeries.data ?? []).filter((item) => Number(item.specialty_id) === Number(specialty.id));

  return (
    <section className={`container section specialty-detail specialty-detail-${key}`}>
      <header className="specialty-detail-hero">
        <Link to="/departments" className="specialty-back-link">{lang === 'ar' ? '→' : '←'} {t('departments.back')}</Link>
        <span className="specialty-detail-icon" aria-hidden="true">{SPECIALTY_ICONS[key]}</span>
        <p className="eyebrow">{t('departments.eyebrow')}</p>
        <h1>{specialtyName(specialty, lang)}</h1>
        <p className="lead">{t(`departments.details.${key}.lead`)}</p>
      </header>

      <div className="specialty-detail-grid">
        <article className="card specialty-detail-card">
          <span className="specialty-detail-kicker">01</span>
          <h2>{t('departments.details.coveredTitle')}</h2>
          <p>{t(`departments.details.${key}.focus`)}</p>
        </article>
        <article className="card specialty-detail-card">
          <span className="specialty-detail-kicker">02</span>
          <h2>{t('departments.details.consultTitle')}</h2>
          <p>{t(`departments.details.${key}.when`)}</p>
        </article>
      </div>

      <section className="specialty-procedures">
        <h2 className="section-title">{t('departments.proceduresTitle')}</h2>
        {surgeries.loading && <p className="muted">{t('departments.proceduresLoading')}</p>}
        {surgeries.error && <p className="alert" role="alert">{t('departments.proceduresError')}</p>}
        {!surgeries.loading && !surgeries.error && procedures.length === 0 && (
          <p className="muted">{t('departments.proceduresEmpty')}</p>
        )}
        {procedures.length > 0 && (
          <ul className="specialty-procedure-list">
            {procedures.map((procedure) => (
              <li key={procedure.id} className="card specialty-procedure-card">
                <span className="surgery-icon" aria-hidden="true">{procedure.icon || '✚'}</span>
                <div>
                  <h3>{localized(procedure, 'name', lang)}</h3>
                  <p className="muted">{localized(procedure, 'summary', lang)}</p>
                </div>
                {procedure.doctors?.length > 0 ? (
                  <Link to={`/surgery/${encodeURIComponent(procedure.slug)}`} className="text-link">
                    {t('departments.procedureBook')} →
                  </Link>
                ) : (
                  <span className="muted small">{t('departments.procedureUnavailable')}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="specialty-detail-cta">
        <div>
          <h2>{t('departments.details.nextTitle')}</h2>
          <p>{t('departments.cardLead')}</p>
        </div>
        <Link to="/doctors" className="btn btn-primary">{t('departments.viewDoctors')}</Link>
      </div>
    </section>
  );
}
