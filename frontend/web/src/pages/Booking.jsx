import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { errorText, postJson, useApi } from '../api.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';
import { formatDateTime } from '../format.js';
import { arabicOr } from '../localize.js';
import SlotPicker, { todayString } from '../components/SlotPicker.jsx';
import PatientFields, { EMPTY_PATIENT } from '../components/PatientFields.jsx';


export default function Booking() {
  const { slug } = useParams();
  const { t, lang } = useLanguage();
  const doctor = useApi(`/book/${encodeURIComponent(slug)}`);
  const publicDoctors = useApi('/api/public/doctors');
  const profile = publicDoctors.data?.find((item) => item.slug === slug);
  const [day, setDay] = useState(todayString);
  const [time, setTime] = useState('');
  const [form, setForm] = useState(EMPTY_PATIENT);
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
      setForm(EMPTY_PATIENT);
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

  const { first_name, last_name, first_name_ar, last_name_ar } = doctor.data.doctor;
  const doctorInfo = { first_name, last_name, first_name_ar, last_name_ar, ...profile };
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
          {profile?.degrees && <p className="doctor-degrees">{arabicOr(profile, 'degrees', lang)}</p>}
          {profile?.bio && <p className="doctor-bio" dir="auto">{arabicOr(profile, 'bio', lang)}</p>}
        </div>
      </div>

      <header className="page-header">
        <h2>{t('booking.title')}</h2>
        <p className="lead">{t('booking.lead')}</p>
      </header>

      {status.error && <p className="alert" role="alert">{status.error}</p>}

      <form className="booking-form" onSubmit={submit}>
        <PatientFields form={form} onChange={update} />
        <SlotPicker slug={slug} day={day} setDay={setDay} time={time} setTime={setTime} />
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
