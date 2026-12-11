import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api.js';
import { doctorName } from './DoctorAvatar.jsx';
import { useLanguage } from '../i18n.jsx';
import { specialtyName } from '../localize.js';

const normalize = (value) => String(value ?? '').trim().toLocaleLowerCase();

export default function SiteSearch({ onClose }) {
  const { t, lang } = useLanguage();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const doctors = useApi('/api/public/doctors');
  const specialties = useApi('/api/public/specialties');
  const surgeries = useApi('/api/public/surgeries');

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const items = useMemo(() => {
    const pages = [
      ['home', t('nav.home'), '/'],
      ['doctors', t('nav.doctors'), '/doctors'],
      ['departments', t('nav.departments'), '/departments'],
      ['services', t('nav.services'), '/services'],
      ['surgery', t('nav.surgery'), '/surgery'],
      ['contact', t('nav.contact'), '/contact'],
      ['news', t('nav.news'), '/news'],
      ['conferences', t('home.content.conferencesTitle'), '/conferences'],
      ['materials', t('home.content.materialsTitle'), '/materials'],
      ['careers', t('home.content.careersTitle'), '/careers'],
    ].map(([id, label, to]) => ({ id: `page-${id}`, label, type: t('search.page'), to }));

    const doctorItems = (doctors.data ?? [])
      .filter((doctor) => doctor.slug)
      .map((doctor) => ({
        id: `doctor-${doctor.id}`,
        label: doctorName(doctor, lang),
        type: t('nav.doctors'),
        to: `/book/${encodeURIComponent(doctor.slug)}`,
      }));

    const specialtyItems = (specialties.data ?? []).map((specialty) => ({
      id: `specialty-${specialty.id}`,
      label: specialtyName(specialty, lang),
      type: t('nav.departments'),
      to: `/departments/${encodeURIComponent(specialty.id)}`,
    }));

    const surgeryItems = (surgeries.data ?? [])
      .filter((surgery) => surgery.slug)
      .map((surgery) => ({
        id: `surgery-${surgery.slug}`,
        label: lang === 'ar' ? (surgery.name_ar || surgery.name_en) : (surgery.name_en || surgery.name_ar),
        type: t('nav.surgery'),
        to: `/surgery/${encodeURIComponent(surgery.slug)}`,
      }));

    return [...pages, ...doctorItems, ...specialtyItems, ...surgeryItems];
  }, [doctors.data, lang, specialties.data, surgeries.data, t]);

  const normalizedQuery = normalize(query);
  const results = useMemo(() => {
    if (!normalizedQuery) return [];
    return items
      .filter((item) => normalize(`${item.label} ${item.type}`).includes(normalizedQuery))
      .slice(0, 10);
  }, [items, normalizedQuery]);
  const loading = doctors.loading || specialties.loading || surgeries.loading;
  const hasError = doctors.error || specialties.error || surgeries.error;

  return (
    <div
      className="site-search-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="site-search-dialog" role="dialog" aria-modal="true" aria-label={t('search.title')}>
        <form className="site-search-form" role="search" onSubmit={(event) => event.preventDefault()}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('search.placeholder')}
            aria-label={t('search.placeholder')}
          />
          <button type="button" className="search-close" onClick={onClose} aria-label={t('search.close')}>×</button>
        </form>
        <div className="site-search-content" aria-live="polite">
          {!normalizedQuery && <p className="muted">{t('search.hint')}</p>}
          {loading && <p className="muted">{t('search.loading')}</p>}
          {hasError && <p className="alert" role="alert">{t('search.partialError')}</p>}
          {normalizedQuery && results.length === 0 && !loading && (
            <p className="muted">{t('search.empty')}</p>
          )}
          {results.length > 0 && (
            <ul className="site-search-results">
              {results.map((item) => (
                <li key={item.id}>
                  <Link to={item.to} onClick={onClose}>
                    <span>{item.label}</span>
                    <small>{item.type}</small>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
