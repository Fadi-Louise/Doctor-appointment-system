import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { errorText, postJson, useApi } from '../api.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';
import SlotPicker, { todayString } from '../components/SlotPicker.jsx';
import PatientFields, { EMPTY_PATIENT } from '../components/PatientFields.jsx';
import { formatDateTime } from '../format.js';
import { arabicOr } from '../localize.js';
import { SurgeryFacts, localized } from './Surgery.jsx';

export default function SurgeryBooking() {
  const { slug } = useParams();
  const { t, lang } = useLanguage();
  const surgeries = useApi('/api/public/surgeries');
  const surgery = surgeries.data?.find((item) => item.slug === slug);
  const [doctorSlug, setDoctorSlug] = useState('');
  const [day, setDay] = useState(todayString);
  const [time, setTime] = useState('');
  const [form, setForm] = useState(EMPTY_PATIENT);
  const [status, setStatus] = useState({ submitting: false, error: '', result: null });

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });
  const chosenSlug = doctorSlug || surgery?.doctors[0]?.slug || '';

  const chooseDoctor = (value) => {
    setDoctorSlug(value);
    setTime('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!time) {
      setStatus({ submitting: false, error: t('booking.pickSlot'), result: null });
      return;
    }
    setStatus({ submitting: true, error: '', result: null });
    const response = await postJson(`/book/${encodeURIComponent(chosenSlug)}`, {
      ...form,
      surgery_type_id: surgery.id,
      appointment_datetime: `${day}T${time}`,
    });
    if (response.ok) {
      setStatus({ submitting: false, error: '', result: response.data });
      setForm(EMPTY_PATIENT);
      setTime('');
    } else {
      setStatus({ submitting: false, error: errorText(response.data, t('booking.error')), result: null });
    }
  };

  if (surgeries.loading) return <section className="container section"><p className="muted">{t('booking.loading')}</p></section>;
  if (!surgery || surgery.doctors.length === 0) {
    return (
      <section className="container section">
        <p className="alert" role="alert">{t('surgery.notFound')}</p>
        <p><Link to="/surgery">{t('surgery.backToList')}</Link></p>
      </section>
    );
  }

  if (status.result) {
    const { appointment, doctor } = status.result;
    return (
      <section className="container section narrow">
        <h1 className="section-title">{t('surgery.thanks')}</h1>
        <p className="lead">
          {t('surgery.received')} <strong>{localized(surgery, 'name', lang)}</strong> {t('booking.at')}{' '}
          <strong>{formatDateTime(appointment.appointment_datetime, lang)}</strong> — {doctorName(doctor, lang)}.
        </p>
        <p className="muted">
          {t('booking.status')}: <strong>{t(`status.${appointment.status}`)}</strong> · {t('booking.reference')} #{appointment.id}
        </p>
        <p>{t('surgery.afterRequest')}</p>
        <button type="button" className="btn btn-secondary" onClick={() => setStatus({ submitting: false, error: '', result: null })}>
          {t('booking.another')}
        </button>
      </section>
    );
  }

  return (
    <section className="container section narrow">
      <p><Link to="/surgery">← {t('surgery.backToList')}</Link></p>
      <div className="card surgery-card surgery-detail">
        <span className="surgery-icon" aria-hidden="true">{surgery.icon}</span>
        <h1>{localized(surgery, 'name', lang)}</h1>
        <p className="lead">{localized(surgery, 'summary', lang)}</p>
        <SurgeryFacts surgery={surgery} />
        <dl className="surgery-notes">
          <dt>{t('surgery.preparation')}</dt>
          <dd>{localized(surgery, 'preparation', lang)}</dd>
          <dt>{t('surgery.recovery')}</dt>
          <dd>{localized(surgery, 'recovery', lang)}</dd>
        </dl>
      </div>

      <header className="page-header">
        <h2>{t('surgery.requestTitle')}</h2>
        <p className="lead">{t('surgery.requestLead')}</p>
      </header>

      {status.error && <p className="alert" role="alert">{status.error}</p>}

      <form className="booking-form" onSubmit={submit}>
        <fieldset className="surgeon-picker">
          <legend>{t('surgery.chooseSurgeon')}</legend>
          {surgery.doctors.map((doctor) => (
            <label key={doctor.slug} className={`surgeon-option${chosenSlug === doctor.slug ? ' is-selected' : ''}`}>
              <input type="radio" name="surgeon" checked={chosenSlug === doctor.slug} onChange={() => chooseDoctor(doctor.slug)} />
              <DoctorAvatar doctor={doctor} src={doctor.photo_url} size="md" />
              <span>
                <strong>{doctorName(doctor, lang)}</strong>
                {doctor.degrees && <small>{arabicOr(doctor, 'degrees', lang)}</small>}
              </span>
            </label>
          ))}
        </fieldset>
        <PatientFields form={form} onChange={update} />
        <SlotPicker key={chosenSlug} slug={chosenSlug} day={day} setDay={setDay} time={time} setTime={setTime} />
        <label>
          {t('surgery.notes')}
          <textarea name="reason" rows="3" maxLength="500" value={form.reason} onChange={update} />
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={status.submitting}>
          {status.submitting ? t('booking.submitting') : t('surgery.submit')}
        </button>
      </form>
    </section>
  );
}
