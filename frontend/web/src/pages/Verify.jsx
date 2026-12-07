import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { formatDateTime } from '../format.js';
import { personName } from '../localize.js';

export default function Verify() {
  const { token } = useParams();
  const { t, lang } = useLanguage();
  const [state, setState] = useState({ loading: true, error: false, data: null });

  useEffect(() => {
    let active = true;
    fetch(`/api/appointments/verify/${encodeURIComponent(token)}`, {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok || !data) throw new Error(`Request failed: ${response.status}`);
        return data;
      })
      .then((data) => {
        if (active) setState({ loading: false, error: false, data });
      })
      .catch(() => {
        if (active) setState({ loading: false, error: true, data: null });
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (state.loading) return <p className="container section">{t('dash.loading')}</p>;

  if (state.error) {
    return (
      <section className="container section narrow">
        <h1 className="section-title">{t('verify.title')}</h1>
        <p className="alert" role="alert">{t('verify.error')}</p>
        <Link to="/login" className="back-link">{t('nav.signIn')}</Link>
      </section>
    );
  }

  const { appointment, doctor, patient } = state.data;
  const name = (person) => (person ? personName(person, lang) : '-');

  return (
    <section className="container section narrow">
      <header className="page-header">
        <h1>{t('verify.title')}</h1>
        <p className="lead">{t('verify.lead')}</p>
      </header>
      <dl className="card appt-details">
        <dt>{t('verify.patient')}</dt>
        <dd>{name(patient)}</dd>
        <dt>{t('verify.doctor')}</dt>
        <dd>{name(doctor)}</dd>
        <dt>{t('appt.when')}</dt>
        <dd>{formatDateTime(appointment.appointment_datetime, lang)}</dd>
        <dt>{t('appt.status')}</dt>
        <dd><strong>{t(`status.${appointment.status}`)}</strong></dd>
      </dl>
    </section>
  );
}
