import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { formatDateTime } from '../format.js';
import { sendJson } from '../api.js';
import { localized } from './Surgery.jsx';
import { personName } from '../localize.js';

const STATUSES = ['pending', 'scheduled', 'canceled', 'completed'];
const fullName = (person) => (person ? `${person.first_name} ${person.last_name}` : '-');

function Table({ headers, rows, empty }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={headers.length} className="empty-cell">{empty}</td></tr>}
          {rows.map((row) => <tr key={row.key}>{row.cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export function AppointmentsPanel({ appointments, run }) {
  const { t, lang } = useLanguage();
  const [filter, setFilter] = useState('all');
  const shown = appointments.filter((a) => filter === 'all' || a.status === filter);

  return (
    <>
      <div className="panel-head">
        <h2 className="dash-heading">{t('admin.appointmentsTitle')}</h2>
        <select aria-label={t('dash.status')} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">{t('admin.allStatuses')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
        </select>
      </div>
      <Table
        headers={[t('dash.when'), t('dash.doctor'), t('dash.patient'), t('report.type'), t('dash.status'), t('admin.actions')]}
        empty={t('admin.noAppointments')}
        rows={shown.map((a) => ({
          key: a.id,
          cells: [
            formatDateTime(a.appointment_datetime, lang),
            personName(a.Doctor, lang),
            <div className="patient-cell"><strong>{fullName(a.Patient)}</strong>{a.Patient?.phone_number && <small dir="ltr">{a.Patient.phone_number}</small>}</div>,
            a.type === 'surgery' && a.SurgeryType
              ? <span className="badge badge-surgery">{localized(a.SurgeryType, 'name', lang)}</span>
              : <span className="badge">{t('report.consultation')}</span>,
            <select
              aria-label={t('dash.status')}
              value={a.status}
              onChange={(e) => run('PUT', `/api/admin/appointments/${a.id}/status`, { status: e.target.value }, 'admin.saved')}
            >
              {STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
            </select>,
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => window.confirm(t('admin.confirmRemoveAppointment')) && run('DELETE', `/api/admin/appointments/${a.id}`, undefined, 'admin.removed')}
            >
              {t('admin.remove')}
            </button>,
          ],
        }))}
      />
    </>
  );
}

function PatientRow({ patient, run }) {
  const { t } = useLanguage();
  const [edit, setEdit] = useState(null);
  const update = (e) => setEdit({ ...edit, [e.target.name]: e.target.value });

  const save = async (event) => {
    event.preventDefault();
    if (await run('PUT', `/api/admin/patients/${patient.id}`, edit, 'admin.saved')) setEdit(null);
  };

  if (!edit) {
    return (
      <tr>
        <td>{fullName(patient)}</td>
        <td dir="ltr">{patient.phone_number}</td>
        <td>{patient.email || '-'}</td>
        <td className="admin-actions">
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEdit({ first_name: patient.first_name, last_name: patient.last_name, phone_number: patient.phone_number, email: patient.email || '' })}>{t('admin.edit')}</button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            onClick={() => window.confirm(t('admin.confirmRemovePatient')) && run('DELETE', `/api/admin/patients/${patient.id}`, undefined, 'admin.removed')}
          >
            {t('admin.remove')}
          </button>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td colSpan={4}>
        <form className="admin-edit-row" onSubmit={save}>
          <input name="first_name" aria-label={t('admin.firstName')} value={edit.first_name} onChange={update} required />
          <input name="last_name" aria-label={t('admin.lastName')} value={edit.last_name} onChange={update} required />
          <input name="phone_number" aria-label={t('admin.phone')} value={edit.phone_number} onChange={update} dir="ltr" placeholder="+963 949273589" pattern="\+[1-9][\d\s-]{7,20}" required />
          <input name="email" type="email" aria-label={t('admin.email')} value={edit.email} onChange={update} dir="ltr" />
          <button type="submit" className="btn btn-sm btn-primary">{t('admin.save')}</button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEdit(null)}>{t('admin.cancel')}</button>
        </form>
      </td>
    </tr>
  );
}

export function PatientsAdminPanel({ patients, run }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = patients.filter((p) => !q || `${fullName(p)} ${p.phone_number} ${p.email ?? ''}`.toLowerCase().includes(q));

  return (
    <>
      <div className="panel-head">
        <h2 className="dash-heading">{t('admin.patientsTitle')} ({patients.length})</h2>
        <input className="search-input" type="search" placeholder={t('admin.search')} aria-label={t('admin.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>{t('admin.name')}</th><th>{t('admin.phone')}</th><th>{t('admin.email')}</th><th>{t('admin.actions')}</th></tr></thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={4} className="empty-cell">{t('admin.noPatients')}</td></tr>}
            {shown.map((p) => <PatientRow key={p.id} patient={p} run={run} />)}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SurgeryRow({ surgery, run }) {
  const { t, lang } = useLanguage();
  const [edit, setEdit] = useState(null);
  const update = (e) => setEdit({ ...edit, [e.target.name]: e.target.value });

  const save = async (event) => {
    event.preventDefault();
    if (await run('PUT', `/api/admin/surgery-types/${surgery.id}`, edit, 'admin.saved')) setEdit(null);
  };

  if (!edit) {
    return (
      <tr>
        <td>{surgery.icon} {localized(surgery, 'name', lang)}</td>
        <td>{surgery.duration_minutes} {t('surgery.minutes')}</td>
        <td>{surgery.hospital_stay_days}</td>
        <td className="admin-actions">
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setEdit({ name_en: surgery.name_en, name_ar: surgery.name_ar, duration_minutes: surgery.duration_minutes, hospital_stay_days: surgery.hospital_stay_days })}
          >
            {t('admin.edit')}
          </button>
        </td>
      </tr>
    );
  }

  return (
    <tr>
      <td colSpan={4}>
        <form className="admin-edit-row" onSubmit={save}>
          <input name="name_en" aria-label="English name" value={edit.name_en} onChange={update} dir="ltr" required />
          <input name="name_ar" aria-label="الاسم بالعربية" value={edit.name_ar} onChange={update} dir="rtl" required />
          <input name="duration_minutes" type="number" min="5" aria-label={t('surgery.duration')} value={edit.duration_minutes} onChange={update} required />
          <input name="hospital_stay_days" type="number" min="0" aria-label={t('surgery.stay')} value={edit.hospital_stay_days} onChange={update} required />
          <button type="submit" className="btn btn-sm btn-primary">{t('admin.save')}</button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEdit(null)}>{t('admin.cancel')}</button>
        </form>
      </td>
    </tr>
  );
}

export function SurgeriesAdminPanel({ surgeryTypes, run }) {
  const { t } = useLanguage();
  return (
    <>
      <h2 className="dash-heading">{t('admin.surgeriesTitle')}</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>{t('dash.surgery')}</th><th>{t('surgery.duration')}</th><th>{t('surgery.stay')}</th><th>{t('admin.actions')}</th></tr></thead>
          <tbody>{surgeryTypes.map((s) => <SurgeryRow key={s.id} surgery={s} run={run} />)}</tbody>
        </table>
      </div>
    </>
  );
}

export function LogsPanel() {
  const { t, lang } = useLanguage();
  const [logs, setLogs] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    sendJson('GET', '/api/admin/logs').then((response) => {
      if (!active) return;
      if (response.ok) setLogs(response.data);
      else setFailed(true);
    });
    return () => { active = false; };
  }, []);

  if (failed) return <p className="alert" role="alert">{t('admin.loadError')}</p>;
  if (!logs) return <p className="muted">{t('admin.loading')}</p>;

  return (
    <>
      <h2 className="dash-heading">{t('admin.notificationLog')}</h2>
      <Table
        headers={[t('dash.when'), t('admin.sentBy'), t('admin.recipient'), t('dash.status'), t('admin.message')]}
        empty={t('admin.noLogs')}
        rows={logs.notifications.map((n) => ({
          key: n.id,
          cells: [
            formatDateTime(n.created_at, lang),
            n.sent_by_role,
            <span dir="ltr">{n.recipient_phone}</span>,
            n.appointment_status ? t(`status.${n.appointment_status}`) : '-',
            <span className="log-cell">{n.message}</span>,
          ],
        }))}
      />
      <h2 className="dash-heading">{t('admin.auditLog')}</h2>
      <Table
        headers={[t('dash.when'), t('admin.actor'), t('admin.action'), t('admin.target'), t('admin.outcome')]}
        empty={t('admin.noLogs')}
        rows={logs.audits.map((a) => ({
          key: a.id,
          cells: [
            formatDateTime(a.created_at, lang),
            a.actor_role ? `${a.actor_role}${a.actor_id ? ` #${a.actor_id}` : ''}` : '-',
            a.action,
            a.target_type ? `${a.target_type} #${a.target_id ?? ''}` : '-',
            a.outcome,
          ],
        }))}
      />
    </>
  );
}
