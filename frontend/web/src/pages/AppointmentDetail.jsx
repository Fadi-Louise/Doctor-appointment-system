import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { errorText, sendJson } from '../api.js';
import RecordsPanel from './RecordsPanel.jsx';
import { formatDateTime } from '../format.js';

// Mirrors TRANSITIONS in backend/utils/appointmentRules.js; the server enforces it
const NEXT_STATUSES = {
  pending: ['scheduled', 'canceled'],
  scheduled: ['completed', 'canceled'],
  completed: [],
  canceled: [],
};

const ACTIVE_STATUSES = ['pending', 'scheduled'];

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
  const [state, setState] = useState({ loading: true, error: false, appointment: null });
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
      if (role !== 'doctor') {
        navigate('/login', { replace: true });
        return;
      }
      const response = await fetch(`/api/appointments/id/${id}`, { headers, credentials: 'same-origin' });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const appointment = await response.json();
      if (!active) return;
      setState({ loading: false, error: false, appointment });
      setForm({
        status: appointment.status,
        appointment_datetime: toLocalInput(appointment.appointment_datetime),
        reason: appointment.reason || '',
      });
    }

    load().catch(() => {
      if (active) setState({ loading: false, error: true, appointment: null });
    });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  if (state.loading) return <p className="container section muted">{t('dash.loading')}</p>;
  if (state.error) return <p className="container section alert" role="alert">{t('appt.error')}</p>;

  const { appointment } = state;
  const editable = ACTIVE_STATUSES.includes(appointment.status);
  const statusOptions = NEXT_STATUSES[appointment.status];

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload = {
      id: appointment.id,
      doctor_id: appointment.doctor_id,
      patient_id: appointment.patient_id,
      appointment_datetime: !form.appointment_datetime
        ? appointment.appointment_datetime
        : new Date(form.appointment_datetime).toISOString(),
      status: form.status,
      reason: form.reason.trim() ? form.reason.trim() : undefined,
    };

    const result = await sendJson('PUT', '/api/appointments/update', payload);
    setSaving(false);

    if (!result.ok) {
      setFeedback({ type: 'error', text: errorText(result.data, t('appt.error')) });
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
    <section className="container section narrow appointment-detail-page">
      <header className="page-header appointment-page-header">
        <Link to="/dashboard" className="back-link">{t('appt.back')}</Link>
        <h1>{t('appt.title')}</h1>
      </header>

      <dl className="card appt-details">
        <div className="appt-detail-item">
          <dt>{t('appt.when')}</dt>
          <dd>{formatDateTime(appointment.appointment_datetime, lang)}</dd>
        </div>
        <div className="appt-detail-item">
          <dt>{t('appt.status')}</dt>
          <dd><span className={`status-badge status-${appointment.status}`}>{t(`status.${appointment.status}`)}</span></dd>
        </div>
        <div className="appt-detail-item appt-detail-reason">
          <dt>{t('appt.reason')}</dt>
          <dd>{appointment.reason || '-'}</dd>
        </div>
      </dl>

      {editable ? (
        <form className="card booking-form appointment-edit-form" onSubmit={save}>
          <h2 className="dash-heading">{t('appt.change')}</h2>
          <label>
            {t('appt.status')}
            <select name="status" value={form.status} onChange={update}>
              <option value={appointment.status}>{t(`status.${appointment.status}`)}</option>
              {statusOptions.map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
            </select>
          </label>
          <label>
            {t('appt.reschedule')}
            <input type="datetime-local" name="appointment_datetime" value={form.appointment_datetime} onChange={update} />
          </label>
          <label>
            {t('appt.reasonLabel')}
            <textarea name="reason" rows="3" value={form.reason} onChange={update} />
          </label>
          {feedback && (
            <p className={feedback.type === 'ok' ? 'alert alert-success' : 'alert'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
              {feedback.text}
            </p>
          )}
          <button type="submit" className="btn btn-primary appt-save-btn" disabled={saving}>
            {saving ? t('appt.saving') : t('appt.save')}
          </button>
        </form>
      ) : (
        <p className="alert appt-final">{t('appt.final')}</p>
      )}

      <div className="card appt-qr">
        <div className="appt-qr-copy">
          <h2>{t('appt.qrAlt')}</h2>
          <p className="muted">{t('appt.qrHint')}</p>
        </div>
        <div className="appt-qr-frame">
          <img src={`/api/appointments/qr/${appointment.id}`} alt={t('appt.qrAlt')} width="180" height="180" />
        </div>
      </div>

      <RecordsPanel appointmentId={appointment.id} />
    </section>
  );
}
