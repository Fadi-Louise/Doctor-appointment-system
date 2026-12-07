import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';

export default function Home() {
  const { t } = useLanguage();
  const specialties = useApi('/api/public/specialties');
  const photos = useApi('/api/public/hospital-photos');
  const gallery = photos.data ?? [];
  const heroPhoto = gallery[0];

  return (
    <>
      <section
        className={`hero${heroPhoto ? ' hero-photo' : ''}`}
        style={heroPhoto ? { backgroundImage: `url("${heroPhoto.url}")` } : undefined}
      >
        <div className="container hero-inner">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1>{t('home.title')}</h1>
          <p className="lead">{t('home.lead')}</p>
          <div className="cta-row">
            <Link to="/doctors" className="btn btn-primary btn-lg">{t('home.viewDoctors')}</Link>
            <Link to="/doctors" className="btn btn-secondary btn-lg">{t('home.bookNow')}</Link>
          </div>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="container section">
          <h2 className="section-title">{t('home.gallery')}</h2>
          <p className="section-lead">{t('home.galleryLead')}</p>
          <ul className="gallery-grid">
            {gallery.map((photo) => (
              <li key={photo.id} className="gallery-item">
                <img src={photo.url} alt={photo.caption || t('home.photoAlt')} loading="lazy" />
                {photo.caption && <span className="gallery-caption">{photo.caption}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="container section">
        <h2 className="section-title">{t('home.specialties')}</h2>
        {specialties.loading && <p className="muted">{t('doctors.loading')}</p>}
        {!specialties.loading && (!specialties.data || specialties.data.length === 0) && (
          <p className="muted">{t('home.specialtiesEmpty')}</p>
        )}
        {specialties.data && specialties.data.length > 0 && (
          <ul className="chip-list">
            {specialties.data.map((item) => (
              <li key={item.id} className="chip">{item.name}</li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
