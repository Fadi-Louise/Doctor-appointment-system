import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';
import { arabicOr } from '../localize.js';

const BIO_LIMIT = 140;

function shortBio(bio) {
  if (!bio) return '';
  return bio.length > BIO_LIMIT ? `${bio.slice(0, BIO_LIMIT).trimEnd()}…` : bio;
}

export default function Doctors() {
  const { t, lang } = useLanguage();
  const doctors = useApi('/api/public/doctors');

  return (
    <section className="container section">
      <header className="page-header">
        <h1>{t('doctors.title')}</h1>
        <p className="lead">{t('doctors.lead')}</p>
      </header>

      {doctors.loading && <p className="muted">{t('doctors.loading')}</p>}
      {doctors.error && <p className="alert" role="alert">{t('doctors.error')}</p>}
      {!doctors.loading && !doctors.error && doctors.data?.length === 0 && (
        <p className="muted">{t('doctors.empty')}</p>
      )}

      <div className="doctor-grid">
        {doctors.data?.map((doctor) => (
          <article key={doctor.id} className="card doctor-card">
            <DoctorAvatar doctor={doctor} src={doctor.photo_url} size="lg" />
            <h2>{doctorName(doctor, lang)}</h2>
            {doctor.degrees && <p className="doctor-degrees">{arabicOr(doctor, 'degrees', lang)}</p>}
            {doctor.bio && <p className="doctor-bio" dir="auto">{shortBio(arabicOr(doctor, 'bio', lang))}</p>}
            <Link to={`/book/${encodeURIComponent(doctor.slug)}`} className="btn btn-primary doctor-card-action">
              {t('doctors.book')}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
