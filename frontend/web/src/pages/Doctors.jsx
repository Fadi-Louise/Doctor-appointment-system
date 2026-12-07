import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';

// Booking happens in the server-rendered app, which already handles appointment rules
const BOOK_PATH = '/api/doctors';

export default function Doctors() {
  const { t, lang } = useLanguage();
  const doctors = useApi('/api/public/doctors');

  return (
    <section className="container section">
      <h1 className="section-title">{t('doctors.title')}</h1>
      <p className="lead">{t('doctors.lead')}</p>

      {doctors.loading && <p className="muted">{t('doctors.loading')}</p>}
      {doctors.error && <p className="alert">{t('doctors.error')}</p>}
      {!doctors.loading && !doctors.error && doctors.data?.length === 0 && (
        <p className="muted">{t('doctors.empty')}</p>
      )}

      <div className="doctor-grid">
        {doctors.data?.map((doctor) => (
          <article key={doctor.id} className="doctor-card">
            <div className="avatar" aria-hidden="true">{doctor.first_name?.[0]}{doctor.last_name?.[0]}</div>
            <h2>{lang === 'ar' ? 'د. ' : 'Dr. '}{doctor.first_name} {doctor.last_name}</h2>
            <a href={BOOK_PATH} className="btn btn-outline">{t('doctors.book')}</a>
          </article>
        ))}
      </div>
    </section>
  );
}
