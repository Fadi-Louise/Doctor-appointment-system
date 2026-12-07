import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';

const DASHBOARD_PATHS = {
  patient: '/api/patients/dashboard/',
  doctor: '/api/doctors/dashboard/',
};

function formatDateTime(value, lang) {
  return new Date(value).toLocaleString(lang === 'ar' ? 'ar' : 'en-GB');
}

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

function PatientView({ data, t, lang }) {
  const rows = (list) => list.map((a) => ({
    key: a.id,
    cells: [<Link to={`/appointments/${a.id}`}>{formatDateTime(a.appointment_datetime, lang)}</Link>, a.doctor ? `Dr. ${fullName(a.doctor)}` : '-', a.status, a.reason || '-'],
  }));
  const headers = [t('dash.when'), t('dash.doctor'), t('dash.status'), t('dash.reason')];

  return (
    <>
      <div className="stat-grid">
        <Stat value={data.stats.upcoming} label={t('dash.upcoming')} />
        <Stat value={data.stats.pending} label={t('dash.awaiting')} tone="text-warning" />
        <Stat value={data.stats.scheduled} label={t('dash.scheduled')} tone="text-primary" />
        <Stat value={data.stats.completed} label={t('dash.completed')} tone="text-success" />
      </div>
      <h2 className="dash-heading">{t('dash.upcomingList')}</h2>
      <AppointmentTable headers={headers} rows={rows(data.upcoming)} empty={t('dash.noUpcoming')} />
      <h2 className="dash-heading">{t('dash.pastList')}</h2>
      <AppointmentTable headers={headers} rows={rows(data.past)} empty={t('dash.noPast')} />
    </>
  );
}

function DoctorView({ data, t, lang }) {
  const { doctor } = data;
  const patientCells = (a, withDate) => [
    <Link to={`/appointments/${a.id}`}>{withDate ? formatDateTime(a.appointment_datetime, lang) : formatTime(a.appointment_datetime, lang)}</Link>,
    fullName(a.patient),
    a.status,
    a.reason || '-',
  ];

  return (
    <>
      <div className="card qr-card">
        <img src={`/api/doctors/booking-qr/${doctor.id}`} alt={t('dash.qrAlt')} width="160" height="160" />
        <div>
          <h2 className="dash-heading">{t('dash.qrTitle')}</h2>
          <p>{t('dash.qrLead')} <Link to={`/book/${doctor.slug}`}>/book/{doctor.slug}</Link></p>
          <a href={`/api/doctors/booking-qr/${doctor.id}?format=svg`} className="btn btn-outline" download>{t('dash.downloadSvg')}</a>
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
        headers={[t('dash.time'), t('dash.patient'), t('dash.status'), t('dash.reason')]}
        rows={data.todayAppointments.map((a) => ({ key: a.id, cells: patientCells(a, false) }))}
        empty={t('dash.noToday')}
      />
      <h2 className="dash-heading">{t('dash.upcomingRequests')}</h2>
      <AppointmentTable
        headers={[t('dash.when'), t('dash.patient'), t('dash.status'), t('dash.reason')]}
        rows={data.upcoming.map((a) => ({ key: a.id, cells: patientCells(a, true) }))}
        empty={t('dash.noUpcoming')}
      />
    </>
  );
}

export default function Dashboard() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: false, role: null, data: null });

  useEffect(() => {
    let active = true;

    async function load() {
      const session = await fetch('/api/auth/me', { headers: { Accept: 'application/json' } });
      if (!session.ok) {
        navigate('/login', { replace: true });
        return;
      }
      const { role, id } = await session.json();
      if (!DASHBOARD_PATHS[role]) {
        navigate('/login', { replace: true });
        return;
      }
      const response = await fetch(`${DASHBOARD_PATHS[role]}${id}`, { headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const data = await response.json();
      if (active) setState({ loading: false, error: false, role, data });
    }

    load().catch(() => {
      if (active) setState({ loading: false, error: true, role: null, data: null });
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    navigate('/login', { replace: true });
  };

  if (state.loading) return <p className="container section">{t('dash.loading')}</p>;
  if (state.error) return <p className="container section alert" role="alert">{t('dash.error')}</p>;

  return (
    <section className="container section">
      <div className="dash-header">
        <h1 className="section-title">
          {state.role === 'doctor'
            ? `${t('dash.welcomeDoctor')} ${fullName(state.data.doctor)}`
            : `${t('dash.welcome')} ${fullName(state.data.patient)}`}
        </h1>
        <div className="dash-actions">
          {state.role === 'patient' && <Link to="/doctors" className="btn btn-gold">{t('dash.bookAppointment')}</Link>}
          <button type="button" className="btn btn-outline" onClick={logout}>{t('dash.signOut')}</button>
        </div>
      </div>

      {state.role === 'doctor'
        ? <DoctorView data={state.data} t={t} lang={lang} />
        : <PatientView data={state.data} t={t} lang={lang} />}
    </section>
  );
}
