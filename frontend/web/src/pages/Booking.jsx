import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { postJson, useApi } from '../api.js';

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  appointment_datetime: '',
  reason: '',
};

export default function Booking() {
  const { slug } = useParams();
  const { t, lang } = useLanguage();
  const doctor = useApi(`/book/${encodeURIComponent(slug)}`);
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState({ submitting: false, error: '', result: null });

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setStatus({ submitting: true, error: '', result: null });
    const response = await postJson(`/book/${encodeURIComponent(slug)}`, form);
    if (response.ok) {
      setStatus({ submitting: false, error: '', result: response.data });
      setForm(EMPTY_FORM);
    } else {
      setStatus({ submitting: false, error: response.data.error || t('booking.error'), result: null });
    }
  };

  if (doctor.loading) {
    return <section className="container section"><p className="muted">{t('booking.loading')}</p></section>;
  }
  if (doctor.error || !doctor.data?.doctor) {
    return <section className="container section"><p className="alert">{t('booking.notFound')}</p></section>;
  }

  const { first_name, last_name } = doctor.data.doctor;
  const doctorName = `${lang === 'ar' ? 'د. ' : 'Dr. '}${first_name} ${last_name}`;

  if (status.result) {
    const { appointment } = status.result;
    const when = new Date(appointment.appointment_datetime).toLocaleString(lang === 'ar' ? 'ar' : 'en-GB');
    return (
      <section className="container section narrow">
        <h1 className="section-title">{t('booking.thanks')}</h1>
        <p className="lead">
          {t('booking.received')} {doctorName} {t('booking.at')} <strong>{when}</strong>.
        </p>
        <p className="muted">
          {t('booking.status')}: <strong>{appointment.status}</strong> · {t('booking.reference')} #{appointment.id}
        </p>
        <button type="button" className="btn btn-outline" onClick={() => setStatus({ submitting: false, error: '', result: null })}>
          {t('booking.another')}
        </button>
      </section>
    );
  }

  return (
    <section className="container section narrow">
      <h1 className="section-title">{t('booking.title')}</h1>
      <p className="lead">{doctorName}. {t('booking.lead')}</p>

      {status.error && <p className="alert" role="alert">{status.error}</p>}

      <form className="booking-form" onSubmit={submit}>
        <div className="form-row">
          <label>
            {t('booking.firstName')}
            <input name="first_name" value={form.first_name} onChange={update} required />
          </label>
          <label>
            {t('booking.lastName')}
            <input name="last_name" value={form.last_name} onChange={update} required />
          </label>
        </div>
        <label>
          {t('booking.email')}
          <input type="email" name="email" value={form.email} onChange={update} required />
        </label>
        <label>
          {t('booking.phone')}
          <input type="tel" name="phone_number" value={form.phone_number} onChange={update} required />
        </label>
        <div className="form-row">
          <label>
            {t('booking.dob')}
            <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={update} required />
          </label>
          <label>
            {t('booking.when')}
            <input type="datetime-local" name="appointment_datetime" value={form.appointment_datetime} onChange={update} required />
          </label>
        </div>
        <label>
          {t('booking.reason')}
          <textarea name="reason" rows="3" value={form.reason} onChange={update} />
        </label>
        <button type="submit" className="btn btn-gold" disabled={status.submitting}>
          {status.submitting ? t('booking.submitting') : t('booking.submit')}
        </button>
      </form>

      <p className="muted"><Link to="/doctors">{t('nav.doctors')}</Link></p>
    </section>
  );
}
