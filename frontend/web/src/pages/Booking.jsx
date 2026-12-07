import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { errorText, postJson, useApi } from '../api.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';
import { formatDateTime } from '../format.js';

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  reason: '',
};

const pad = (n) => String(n).padStart(2, '0');
const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const nowTime = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function Booking() {
  const { slug } = useParams();
  const { t, lang } = useLanguage();
  const doctor = useApi(`/book/${encodeURIComponent(slug)}`);
  const publicDoctors = useApi('/api/public/doctors');
  const profile = publicDoctors.data?.find((item) => item.slug === slug);
  const [day, setDay] = useState(todayString);
  const [time, setTime] = useState('');
  const availability = useApi(`/api/public/doctors/${encodeURIComponent(slug)}/availability?date=${day}`);
  const booked = new Set(availability.data?.booked ?? []);
  const slots = availability.data?.slots ?? [];
  const slotsReady = !availability.loading && !availability.error;
  const noSlotsMessage = !slotsReady || slots.length
    ? null
    : t(availability.data?.scheduled ? 'booking.dayClosed' : 'booking.noHoursYet');
  const dayFull = slotsReady && slots.length > 0 && slots.every((slot) => booked.has(slot));
  const [form, setForm] = useState(EMPTY_FORM);
  const [status, setStatus] = useState({ submitting: false, error: '', result: null });

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    if (!time) {
      setStatus({ submitting: false, error: t('booking.pickSlot'), result: null });
      return;
    }
    setStatus({ submitting: true, error: '', result: null });
    const response = await postJson(`/book/${encodeURIComponent(slug)}`, { ...form, appointment_datetime: `${day}T${time}` });
    if (response.ok) {
      setStatus({ submitting: false, error: '', result: response.data });
      setForm(EMPTY_FORM);
      setTime('');
    } else {
      setStatus({ submitting: false, error: errorText(response.data, t('booking.error')), result: null });
    }
  };

  if (doctor.loading) {
    return <section className="container section"><p className="muted">{t('booking.loading')}</p></section>;
  }
  if (doctor.error || !doctor.data?.doctor) {
    return <section className="container section"><p className="alert" role="alert">{t('booking.notFound')}</p></section>;
  }

  const { first_name, last_name } = doctor.data.doctor;
  const doctorInfo = { first_name, last_name, ...profile };
  const doctorLabel = doctorName(doctorInfo, lang);

  if (status.result) {
    const { appointment } = status.result;
    const when = formatDateTime(appointment.appointment_datetime, lang);
    return (
      <section className="container section narrow">
        <h1 className="section-title">{t('booking.thanks')}</h1>
        <p className="lead">
          {t('booking.received')} {doctorLabel} {t('booking.at')} <strong>{when}</strong>.
        </p>
        <p className="muted">
          {t('booking.status')}: <strong>{t(`status.${appointment.status}`)}</strong> · {t('booking.reference')} #{appointment.id}
        </p>
        <button type="button" className="btn btn-secondary" onClick={() => setStatus({ submitting: false, error: '', result: null })}>
          {t('booking.another')}
        </button>
      </section>
    );
  }

  return (
    <section className="container section narrow">
      <div className="card doctor-header">
        <DoctorAvatar doctor={doctorInfo} src={profile?.photo_url} size="xl" />
        <div className="doctor-header-body">
          <h1>{doctorLabel}</h1>
          {profile?.degrees && <p className="doctor-degrees">{profile.degrees}</p>}
          {profile?.bio && <p className="doctor-bio" dir="auto">{profile.bio}</p>}
        </div>
      </div>

      <header className="page-header">
        <h2>{t('booking.title')}</h2>
        <p className="lead">{t('booking.lead')}</p>
      </header>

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
          <input type="email" name="email" value={form.email} onChange={update} />
        </label>
        <label>
          {t('booking.phone')}
          <input type="tel" name="phone_number" placeholder="+963 *******" value={form.phone_number} onChange={update} required />
        </label>
        <div className="form-row">
          <label>
            {t('booking.dob')}
            <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={update} required />
          </label>
        </div>
        <div className="slot-section">
          <label>
            {t('booking.when')}
            <input type="date" min={todayString()} value={day} onChange={(e) => { setDay(e.target.value); setTime(''); }} required />
          </label>
          {availability.loading && <p className="muted small" role="status">{t('booking.checking')}</p>}
          {availability.error && <p className="alert" role="alert">{t('booking.availabilityError')}</p>}
          {noSlotsMessage && <p className="alert" role="status">{noSlotsMessage}</p>}
          {dayFull && <p className="alert" role="status">{t('booking.dayFull')}</p>}
          <div className="slot-grid" role="group" aria-label={t('booking.when')}>
            {slots.map((slot) => {
              const taken = slotsReady && booked.has(slot);
              const past = day === todayString() && slot <= nowTime();
              const disabled = !slotsReady || taken || past;
              const classes = ['slot', taken && 'slot-taken', time === slot && 'slot-selected'].filter(Boolean).join(' ');
              return (
                <button
                  type="button"
                  key={slot}
                  className={classes}
                  disabled={disabled}
                  aria-pressed={time === slot}
                  onClick={() => setTime(time === slot ? '' : slot)}
                >
                  {time === slot && <span className="slot-check" aria-hidden="true">✓</span>}
                  <span className="slot-time">{slot}</span>
                  {taken && <span className="slot-tag">{t('booking.slotTaken')}</span>}
                </button>
              );
            })}
          </div>
          <p className={time ? 'slot-summary chosen' : 'slot-summary'} role="status">
            {time ? <>{t('booking.selectedTime')}: <strong>{time}</strong> ✓</> : t('booking.noTimeYet')}
          </p>
          <div className="slot-legend">
            <span><i className="legend-dot legend-free" />{t('booking.slotFree')}</span>
            <span><i className="legend-dot legend-taken" />{t('booking.slotTaken')}</span>
            <span><i className="legend-dot legend-selected" />{t('booking.slotSelected')}</span>
          </div>
        </div>
        <label>
          {t('booking.reason')}
          <textarea name="reason" rows="3" value={form.reason} onChange={update} />
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={status.submitting}>
          {status.submitting ? t('booking.submitting') : t('booking.submit')}
        </button>
      </form>

      <p className="muted"><Link to="/doctors">{t('nav.doctors')}</Link></p>
    </section>
  );
}
