import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import AlertControls from '../components/AlertControls.jsx';
import { playChime, showSystemNotification } from '../notify.js';
import DoctorProfile from './DoctorProfile.jsx';
import AvailabilityPanel from './AvailabilityPanel.jsx';
import PatientsPanel from './PatientsPanel.jsx';
import ReportPanel from './ReportPanel.jsx';
import NoticeComposer from '../components/NoticeComposer.jsx';
import { localized, stayText } from './Surgery.jsx';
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

const TABS = ['overview', 'surgeries', 'patients', 'report', 'settings'];
const POLL_MS = 15000;

export default function Dashboard() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: false, data: null });
  const [tab, setTab] = useState('overview');
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(false);
  const [composer, setComposer] = useState(null);
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  const seenRef = useRef(null);
  const doctorId = state.data?.doctor.id;

  const loadDashboard = useCallback(async (id) => {
    const response = await fetch(`/api/doctors/dashboard/${id}`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return response.json();
  }, []);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  // Poll for new pending requests; chime, pop up and badge the tab title when one arrives
  useEffect(() => {
    if (!doctorId) return undefined;
    const baseTitle = document.title.replace(/^\(\d+\)\s*/, '');
    let active = true;

    async function check() {
      try {
        const data = await loadDashboard(doctorId);
        if (!active) return;
        const pending = data.pendingRequests ?? [];
        const ids = new Set(pending.map((p) => p.id));
        const fresh = seenRef.current ? pending.filter((p) => !seenRef.current.has(p.id)) : [];
        seenRef.current = ids;
        document.title = ids.size > 0 ? `(${ids.size}) ${baseTitle}` : baseTitle;
        setState((prev) => (prev.data ? { ...prev, data } : prev));
        if (fresh.length > 0) {
          if (soundRef.current) playChime();
          const who = fresh.length === 1 ? fullName(fresh[0].patient) : `${fresh.length} ${t('alerts.newRequests')}`;
          showSystemNotification(t('alerts.newRequest'), who);
        }
      } catch {
        // Keep the last known data; the next poll will retry.
      }
    }

    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
      document.title = baseTitle;
    };
  }, [doctorId, loadDashboard, t]);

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
      const data = await loadDashboard(id);
      if (active) setState({ loading: false, error: false, data });
    }

    load().catch(() => {
      if (active) setState({ loading: false, error: true, data: null });
    });
    return () => {
      active = false;
    };
  }, [navigate, loadDashboard]);

  // Accepts or declines a pending request, reloads the dashboard, then offers the WhatsApp message
  async function decide(appointment, decision) {
    setBusyId(appointment.id);
    setActionError(false);
    try {
      const response = await fetch(`/api/appointments/${appointment.id}/decision`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ decision }),
      });
      if (!response.ok) throw new Error(`Request failed: ${response.status}`);
      const data = await loadDashboard(state.data.doctor.id);
      setComposer({ id: appointment.id, decision, name: fullName(appointment.patient) });
      setState({ loading: false, error: false, data });
    } catch {
      setActionError(true);
    } finally {
      setBusyId(null);
    }
  }

  if (state.loading) return <p className="container section muted">{t('dash.loading')}</p>;
  if (state.error) return <p className="container section alert" role="alert">{t('dash.error')}</p>;

  const { data } = state;
  const { doctor } = data;
  const doctorLabel = fullName(doctor);

  const typeCell = (a) => (a.type === 'surgery'
    ? <span className="badge badge-surgery">{a.surgery ? localized(a.surgery, 'name', lang) : t('report.surgery')}</span>
    : <span className="badge">{t('report.consultation')}</span>);

  const actionsCell = (a) => {
    if (a.status === 'pending') {
      return (
        <div className="decision-actions">
          <button type="button" className="btn btn-primary btn-sm" disabled={busyId === a.id} onClick={() => decide(a, 'accept')}>{t('dash.accept')}</button>
          <button type="button" className="btn btn-danger btn-sm" disabled={busyId === a.id} onClick={() => decide(a, 'decline')}>{t('dash.decline')}</button>
        </div>
      );
    }
    if (a.status === 'scheduled' || a.status === 'canceled') {
      return (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setComposer({ id: a.id, decision: undefined, name: fullName(a.patient) })}>
          {t('dash.notifyWhatsapp')}
        </button>
      );
    }
    return '-';
  };

  const patientCell = (a) => (
    <div className="patient-cell">
      <strong>{fullName(a.patient)}</strong>
      {a.patient?.phone_number && <small dir="ltr">{a.patient.phone_number}</small>}
    </div>
  );

  const row = (a, withDate) => ({
    key: a.id,
    cells: [
      <Link to={`/appointments/${a.id}`}>{withDate ? formatDateTime(a.appointment_datetime, lang) : formatTime(a.appointment_datetime, lang)}</Link>,
      patientCell(a),
      typeCell(a),
      t(`status.${a.status}`),
      a.reason || '-',
      actionsCell(a),
    ],
  });
  const headers = (first) => [first, t('dash.patient'), t('report.type'), t('dash.status'), t('dash.reason'), t('dash.actions')];

  const surgeryRows = data.surgeries ?? [];
  const surgeryCount = (status) => surgeryRows.filter((a) => a.status === status).length;

  return (
    <section className="container section">
      <header className="page-header">
        <h1>{`${t('dash.welcomeDoctor')} ${doctorLabel}`}</h1>
      </header>

      <nav className="tabs no-print" role="tablist" aria-label={t('dash.sections')}>
        {TABS.map((name) => (
          <button type="button" role="tab" key={name} aria-selected={tab === name} className={tab === name ? 'is-active' : ''} onClick={() => setTab(name)}>
            {t(`dash.tab.${name}`)}
            {name === 'overview' && data.stats.pending > 0 && <span className="tab-count">{data.stats.pending}</span>}
          </button>
        ))}
      </nav>

      {actionError && <p className="alert" role="alert">{t('dash.decisionFailed')}</p>}
      <AlertControls soundOn={soundOn} onSoundChange={setSoundOn} />
      {composer && (
        <NoticeComposer
          key={`${composer.id}-${composer.decision ?? 'update'}`}
          appointmentId={composer.id}
          patientName={composer.name}
          decision={composer.decision}
          onClose={() => setComposer(null)}
        />
      )}

      {tab === 'overview' && (
        <>
          <div className="stat-grid">
            <Stat value={data.stats.today} label={t('dash.today')} />
            <Stat value={data.stats.pending} label={t('dash.pendingRequests')} tone="text-warning" />
            <Stat value={data.stats.scheduled} label={t('dash.scheduled')} tone="text-primary" />
            <Stat value={data.stats.completed} label={t('dash.completed')} tone="text-success" />
          </div>
          <h2 className="dash-heading">{t('dash.todayList')}</h2>
          <AppointmentTable headers={headers(t('dash.time'))} rows={data.todayAppointments.map((a) => row(a, false))} empty={t('dash.noToday')} />
          <h2 className="dash-heading">{t('dash.upcomingRequests')}</h2>
          <AppointmentTable headers={headers(t('dash.when'))} rows={data.upcoming.map((a) => row(a, true))} empty={t('dash.noUpcoming')} />
        </>
      )}

      {tab === 'surgeries' && (
        <>
          <div className="stat-grid">
            <Stat value={surgeryRows.length} label={t('report.surgeries')} />
            <Stat value={surgeryCount('pending')} label={t('dash.pendingRequests')} tone="text-warning" />
            <Stat value={surgeryCount('scheduled')} label={t('dash.scheduled')} tone="text-primary" />
            <Stat value={surgeryCount('completed')} label={t('dash.completed')} tone="text-success" />
          </div>
          <h2 className="dash-heading">{t('dash.surgeryList')}</h2>
          <AppointmentTable
            headers={[t('dash.when'), t('dash.patient'), t('dash.surgery'), t('surgery.duration'), t('surgery.stay'), t('dash.status'), t('dash.reason'), t('dash.actions')]}
            rows={surgeryRows.map((a) => ({
              key: a.id,
              cells: [
                <Link to={`/appointments/${a.id}`}>{formatDateTime(a.appointment_datetime, lang)}</Link>,
                patientCell(a),
                a.surgery ? localized(a.surgery, 'name', lang) : '-',
                a.surgery ? `${a.surgery.duration_minutes} ${t('surgery.minutes')}` : '-',
                a.surgery ? stayText(t, a.surgery.hospital_stay_days) : '-',
                t(`status.${a.status}`),
                a.reason || '-',
                actionsCell(a),
              ],
            }))}
            empty={t('dash.noSurgeries')}
          />
          <p className="muted"><Link to="/surgery">{t('dash.publicSurgeryPage')}</Link></p>
        </>
      )}

      {tab === 'patients' && <PatientsPanel doctorId={doctor.id} />}
      {tab === 'report' && <ReportPanel doctorId={doctor.id} doctorName={doctorLabel} />}

      {tab === 'settings' && (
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
        </>
      )}
    </section>
  );
}
