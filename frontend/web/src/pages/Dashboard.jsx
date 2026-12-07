import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import DoctorProfile from './DoctorProfile.jsx';
import AvailabilityPanel from './AvailabilityPanel.jsx';
import { formatDateTime } from '../format.js';


function formatTime(value, lang) {
  return new Date(value).toLocaleTimeString(lang === 'ar' ? 'ar' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
}

function fullName(person) {
  return person ? `${person.first_name} ${person.last_name}` : '-';
}

function Stat({ value, label, tone }) {
  return (
    <div className="card stat-card">
      <div className={`stat-value ${tone || ''}`}>{value}</div>
      <div>{label}</div>
    </div>
  );
}

function AppointmentTable({ headers, rows, empty }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={headers.length} className="empty-cell">{empty}</td></tr>
          )}
          {rows.map((row) => (
            <tr key={row.key}>
              {row.cells.map((cell, index) => <td key={index}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DoctorView({ data, t, lang, onDecide, busyId }) {
  const { doctor } = data;
  const patientCells = (a, withDate) => [
    <Link to={`/appointments/${a.id}`}>{withDate ? formatDateTime(a.appointment_datetime, lang) : formatTime(a.appointment_datetime, lang)}</Link>,
    fullName(a.patient),
    t(`status.${a.status}`),
    a.reason || '-',
    a.status === 'pending' ? (
      <div className="decision-actions">
        <button type="button" className="btn btn-primary btn-sm" disabled={busyId === a.id} onClick={() => onDecide(a.id, 'accept')}>{t('dash.accept')}</button>
        <button type="button" className="btn btn-danger btn-sm" disabled={busyId === a.id} onClick={() => onDecide(a.id, 'decline')}>{t('dash.decline')}</button>
      </div>
    ) : a.status === 'scheduled' ? (
      <a className="btn btn-secondary btn-sm" href={`/api/appointments/whatsapp/${a.id}`} target="_blank" rel="noopener">{t('dash.notifyWhatsapp')}</a>
    ) : '-',
  ];

  return (
    <>
      <DoctorProfile doctorId={doctor.id} />
      <AvailabilityPanel doctorId={doctor.id} />

      <div className="card qr-card">
        <img src={`/api/doctors/booking-qr/${doctor.id}`} alt={t('dash.qrAlt')} width="160" height="160" />
        <div>
          <h2 className="dash-heading">{t('dash.qrTitle')}</h2>
          <p>{t('dash.qrLead')} <Link to={`/book/${doctor.slug}`}>/book/{doctor.slug}</Link></p>
          <a href={`/api/doctors/booking-qr/${doctor.id}?format=svg`} className="btn btn-secondary" download>{t('dash.downloadSvg')}</a>
        </div>
      </div>

      <div className="stat-grid">
        <Stat value={data.stats.today} label={t('dash.today')} />
        <Stat value={data.stats.pending} label={t('dash.pendingRequests')} tone="text-warning" />
        <Stat value={data.stats.scheduled} label={t('dash.scheduled')} tone="text-primary" />
        <Stat value={data.stats.completed} label={t('dash.completed')} tone="text-success" />
      </div>

      <h2 className="dash-heading">{t('dash.todayList')}</h2>
      <AppointmentTable
        headers={[t('dash.time'), t('dash.patient'), t('dash.status'), t('dash.reason'), t('dash.actions')]}
        rows={data.todayAppointments.map((a) => ({ key: a.id, cells: patientCells(a, false) }))}
        empty={t('dash.noToday')}
      />
      <h2 className="dash-heading">{t('dash.upcomingRequests')}</h2>
      <AppointmentTable
        headers={[t('dash.when'), t('dash.patient'), t('dash.status'), t('dash.reason'), t('dash.actions')]}
        rows={data.upcoming.map((a) => ({ key: a.id, cells: patientCells(a, true) }))}
        empty={t('dash.noUpcoming')}
      />
    </>
  );
}

export default function Dashboard() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: false, data: null });
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const session = await fetch('/api/auth/me', { headers: { Accept: 'application/json' } });
      if (!session.ok) {
        navigate('/login', { replace: true });
        return;
      }
      const { role, id } = await session.json();
      if (role !== 'doctor') {
        navigate('/login', { replace: true });
        return;
      }
      const response = await fetch(`/api/doctors/dashboard/${id}`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const data = await response.json();
      if (active) setState({ loading: false, error: false, data });
    }

    load().catch(() => {
      if (active) setState({ loading: false, error: true, data: null });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  // Accepts or declines a pending request, then reloads the dashboard
  async function decide(appointmentId, decision) {
    setBusyId(appointmentId);
    setActionError(false);
    try {
      const response = await fetch(`/api/appointments/${appointmentId}/decision`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ decision }),
      });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const refresh = await fetch(`/api/doctors/dashboard/${state.data.doctor.id}`, { headers: { Accept: 'application/json' } });
      if (!refresh.ok) throw new Error(`Request failed: ${refresh.status}`);
      const target = [...state.data.todayAppointments, ...state.data.upcoming].find((a) => a.id === appointmentId);
      setNotice({ id: appointmentId, decision, name: target ? fullName(target.patient) : '' });
      setState({ loading: false, error: false, data: await refresh.json() });
    } catch {
      setActionError(true);
    } finally {
      setBusyId(null);
    }
  }

  if (state.loading) return <p className="container section muted">{t('dash.loading')}</p>;
  if (state.error) return <p className="container section alert" role="alert">{t('dash.error')}</p>;

  return (
    <section className="container section">
      <header className="page-header">
        <h1>{`${t('dash.welcomeDoctor')} ${fullName(state.data.doctor)}`}</h1>
      </header>

      {actionError && <p className="alert" role="alert">{t('dash.decisionFailed')}</p>}
      {notice && (
        <div className="card notice-card">
          <p>{t(notice.decision === 'accept' ? 'dash.acceptedNotice' : 'dash.declinedNotice')} <strong>{notice.name}</strong></p>
          <a className="btn btn-secondary btn-sm" href={`/api/appointments/whatsapp/${notice.id}${notice.decision === 'decline' ? '?decision=decline' : ''}`} target="_blank" rel="noopener">{t('dash.notifyWhatsapp')}</a>
        </div>
      )}
      <DoctorView data={state.data} t={t} lang={lang} onDecide={decide} busyId={busyId} />
    </section>
  );
}
