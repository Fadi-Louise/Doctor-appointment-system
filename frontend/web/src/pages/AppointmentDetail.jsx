import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { sendJson } from '../api.js';
import RecordsPanel from './RecordsPanel.jsx';

// Mirrors TRANSITIONS in backend/utils/appointmentRules.js; the server enforces it
const NEXT_STATUSES = {
  pending: ['scheduled', 'canceled'],
  scheduled: ['completed', 'canceled'],
  completed: [],
  canceled: [],
};

const ACTIVE_STATUSES = ['pending', 'scheduled'];

function formatDateTime(value, lang) {
  return new Date(value).toLocaleString(lang === 'ar' ? 'ar' : 'en-GB');
}

// datetime-local inputs expect local wall-clock time without a timezone
function toLocalInput(value) {
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function AppointmentDetail() {
  const { id } = useParams();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: false, role: null, appointment: null });
  const [form, setForm] = useState({ status: '', appointment_datetime: '', reason: '' });
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const headers = { Accept: 'application/json' };

    async function load() {
      const session = await fetch('/api/auth/me', { headers, credentials: 'same-origin' });
      if (!session.ok) {
        navigate('/login', { replace: true });
        return;
      }
      const { role } = await session.json();
      const response = await fetch(`/api/appointments/id/${id}`, { headers, credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const appointment = await response.json();
      if (!active) return;
      setState({ loading: false, error: false, role, appointment });
      setForm({
        status: appointment.status,
        appointment_datetime: toLocalInput(appointment.appointment_datetime),
        reason: appointment.reason || '',
      });
    }

    load().catch(() => {
      if (active) setState({ loading: false, error: true, role: null, appointment: null });
    });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  if (state.loading) return <p className="container section">{t('dash.loading')}</p>;
  if (state.error) return <p className="container section alert" role="alert">{t('appt.error')}</p>;

  const { appointment, role } = state;
  const editable = ACTIVE_STATUSES.includes(appointment.status);
  const isPatient = role === 'patient';
  // Patients may only cancel; doctors can also move the time and edit the reason
  const statusOptions = NEXT_STATUSES[appointment.status].filter((status) => !isPatient || status === 'canceled');

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      id: appointment.id,
      doctor_id: appointment.doctor_id,
      patient_id: appointment.patient_id,
      appointment_datetime: isPatient || !form.appointment_datetime
        ? appointment.appointment_datetime
        : new Date(form.appointment_datetime).toISOString(),
      status: form.status,
      reason: !isPatient && form.reason.trim() ? form.reason.trim() : undefined,
    };

    const result = await sendJson('PUT', '/api/appointments/update', payload);
    setSaving(false);

    if (!result.ok) {
      const message = result.data.error || result.data.errors?.[0]?.msg || t('appt.error');
      setFeedback({ type: 'error', text: message });
      return;
    }

    setState((current) => ({
      ...current,
      appointment: {
        ...current.appointment,
        status: payload.status,
        appointment_datetime: payload.appointment_datetime,
        reason: payload.reason ?? current.appointment.reason,
      },
    }));
    setFeedback({ type: 'ok', text: t('appt.saved') });
  };

  return (
    <section className="container section narrow">
      <Link to="/dashboard" className="back-link">{t('appt.back')}</Link>
      <h1 className="section-title">{t('appt.title')}</h1>

      <dl className="card appt-details">
        <dt>{t('appt.when')}</dt>
        <dd>{formatDateTime(appointment.appointment_datetime, lang)}</dd>
        <dt>{t('appt.status')}</dt>
        <dd><strong>{appointment.status}</strong></dd>
        <dt>{t('appt.reason')}</dt>
        <dd>{appointment.reason || '-'}</dd>
      </dl>

      {editable ? (
        <form className="booking-form" onSubmit={save}>
          <h2 className="dash-heading">{t('appt.change')}</h2>
          <label>
            {t('appt.status')}
            <select name="status" value={form.status} onChange={update}>
              <option value={appointment.status}>{appointment.status}</option>
              {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          {!isPatient && (
            <>
              <label>
                {t('appt.reschedule')}
                <input type="datetime-local" name="appointment_datetime" value={form.appointment_datetime} onChange={update} />
              </label>
              <label>
                {t('appt.reasonLabel')}
                <textarea name="reason" rows="3" value={form.reason} onChange={update} />
              </label>
            </>
          )}
          {feedback && (
            <p className={feedback.type === 'ok' ? 'lead' : 'alert'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
              {feedback.text}
            </p>
          )}
          <button type="submit" className="btn btn-gold" disabled={saving}>
            {saving ? t('appt.saving') : t('appt.save')}
          </button>
        </form>
      ) : (
        <p className="muted">{t('appt.final')}</p>
      )}

      <div className="card appt-qr">
        <img src={`/api/appointments/qr/${appointment.id}`} alt={t('appt.qrAlt')} width="180" height="180" />
        <p className="muted">{t('appt.qrHint')}</p>
      </div>

      {!isPatient && <RecordsPanel appointmentId={appointment.id} />}
    </section>
  );
}
