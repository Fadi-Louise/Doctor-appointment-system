import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import { doctorName } from '../components/DoctorAvatar.jsx';

// Picks the Arabic or English version of a catalog field
export const localized = (item, field, lang) => item[`${field}_${lang === 'ar' ? 'ar' : 'en'}`] ?? item[`${field}_en`];

export function stayText(t, days) {
  if (!days) return t('surgery.sameDay');
  return days === 1 ? t('surgery.oneDay') : `${days} ${t('surgery.days')}`;
}

export function SurgeryFacts({ surgery }) {
  const { t, lang } = useLanguage();
  return (
    <ul className="surgery-facts">
      <li><span>{t('surgery.duration')}</span><strong>{surgery.duration_minutes} {t('surgery.minutes')}</strong></li>
      <li>
        <span>{t('surgery.stay')}</span>
        <strong>{stayText(t, surgery.hospital_stay_days)}</strong>
      </li>
      <li><span>{t('surgery.anesthesia')}</span><strong>{localized(surgery, 'anesthesia', lang)}</strong></li>
    </ul>
  );
}

export default function Surgery() {
  const { t, lang } = useLanguage();
  const surgeries = useApi('/api/public/surgeries');
  const list = surgeries.data ?? [];
  const groups = [...new Set(list.map((item) => item.specialty))];
  const groupLabel = (group) => {
    const sample = list.find((item) => item.specialty === group);
    return lang === 'ar' && sample?.specialty_ar ? sample.specialty_ar : group;
  };

  return (
    <section className="container section">
      <header className="page-header">
        <p className="eyebrow">{t('surgery.eyebrow')}</p>
        <h1>{t('surgery.title')}</h1>
        <p className="lead">{t('surgery.lead')}</p>
      </header>

      {surgeries.loading && <p className="muted">{t('booking.loading')}</p>}
      {surgeries.error && <p className="alert" role="alert">{t('surgery.loadError')}</p>}

      {groups.map((group) => (
        <div key={group} className="surgery-group">
          <h2 className="section-title">{groupLabel(group)}</h2>
          <div className="surgery-grid">
            {list.filter((item) => item.specialty === group).map((surgery) => (
              <article key={surgery.slug} className="card surgery-card">
                <span className="surgery-icon" aria-hidden="true">{surgery.icon}</span>
                <h3>{localized(surgery, 'name', lang)}</h3>
                <p className="muted">{localized(surgery, 'summary', lang)}</p>
                <SurgeryFacts surgery={surgery} />
                <dl className="surgery-notes">
                  <dt>{t('surgery.preparation')}</dt>
                  <dd>{localized(surgery, 'preparation', lang)}</dd>
                  <dt>{t('surgery.recovery')}</dt>
                  <dd>{localized(surgery, 'recovery', lang)}</dd>
                </dl>
                <p className="small">
                  {surgery.doctors.length > 0 ? (
                    <>
                      {t('surgery.surgeons')}:{' '}
                      {surgery.doctors.map((d, i) => (
                        <span key={d.id ?? i}>
                          {i > 0 && '، '}
                          <bdi>{doctorName(d, lang)}</bdi>
                        </span>
                      ))}
                    </>
                  ) : t('surgery.noSurgeon')}
                </p>
                {surgery.doctors.length > 0 ? (
                  <Link to={`/surgery/${encodeURIComponent(surgery.slug)}`} className="btn btn-primary">{t('surgery.book')}</Link>
                ) : (
                  <button type="button" className="btn btn-secondary" disabled>{t('surgery.unavailable')}</button>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
