import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import { formatDateTime } from '../format.js';
import { localized } from './Surgery.jsx';

const dateOnly = (value, lang) => (value ? new Date(value).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', { dateStyle: 'medium' }) : '-');

function PatientFile({ doctorId, patientId, onBack }) {
  const { t, lang } = useLanguage();
  const file = useApi(`/api/doctors/account/${doctorId}/patients/${patientId}`);
  const [open, setOpen] = useState(null);

  if (file.loading) return <p className="muted">{t('booking.loading')}</p>;
  if (file.error || !file.data) return <p className="alert" role="alert">{t('patients.loadError')}</p>;
  const { patient, appointments, log } = file.data;
  const fullName = `${patient.first_name} ${patient.last_name}`;

  return (
    <div className="patient-file">
      <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>← {t('patients.back')}</button>
      <div className="card patient-card">
        <h3>{fullName}</h3>
        <dl className="detail-list">
          <div><dt>{t('booking.phone')}</dt><dd dir="ltr">{patient.phone_number}</dd></div>
          <div><dt>{t('patients.email')}</dt><dd>{patient.email || '-'}</dd></div>
          <div><dt>{t('booking.dob')}</dt><dd>{dateOnly(patient.date_of_birth, lang)}{patient.age !== null && ` (${patient.age} ${t('patients.years')})`}</dd></div>
          <div><dt>{t('patients.visits')}</dt><dd>{appointments.length}</dd></div>
        </dl>
      </div>

      <h4 className="dash-heading">{t('patients.history')}</h4>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('dash.when')}</th><th>{t('report.type')}</th><th>{t('dash.status')}</th><th>{t('dash.reason')}</th><th>{t('patients.records')}</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => (
              <tr key={a.id}>
                <td><Link to={`/appointments/${a.id}`}>{formatDateTime(a.appointment_datetime, lang)}</Link></td>
                <td>{a.type === 'surgery' ? `${t('report.surgery')}: ${a.surgery ? localized(a.surgery, 'name', lang) : ''}` : t('report.consultation')}</td>
                <td>{t(`status.${a.status}`)}</td>
                <td>{a.reason || '-'}</td>
                <td>
                  {a.records.length === 0 && '-'}
                  {a.records.map((r) => (
                    <div key={r.id}><a href={`/api/records/${r.id}/download`}>{r.original_name}</a></div>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="dash-heading">{t('patients.log')}</h4>
      {log.length === 0 && <p className="muted">{t('patients.noLog')}</p>}
      <ul className="log-list">
        {log.map((entry) => (
          <li key={entry.id} className="card log-entry">
            <button type="button" className="log-toggle" aria-expanded={open === entry.id} onClick={() => setOpen(open === entry.id ? null : entry.id)}>
              <span>{formatDateTime(entry.created_at, lang)}</span>
              <span className="muted">#{entry.appointment_id} · {t(`status.${entry.appointment_status}`)}</span>
            </button>
            {open === entry.id && <p className="log-message" dir="auto">{entry.message}</p>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PatientsPanel({ doctorId }) {
  const { t, lang } = useLanguage();
  const patients = useApi(`/api/doctors/account/${doctorId}/patients`);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => setSelected(null), [doctorId]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (patients.data ?? []).filter((p) =>
      !needle || `${p.first_name} ${p.last_name} ${p.phone_number} ${p.email ?? ''}`.toLowerCase().includes(needle));
  }, [patients.data, query]);

  if (selected) return <PatientFile doctorId={doctorId} patientId={selected} onBack={() => setSelected(null)} />;

  return (
    <div>
      <div className="panel-head">
        <h2 className="dash-heading">{t('patients.title')}</h2>
        <input type="search" className="search-input" placeholder={t('patients.search')} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {patients.loading && <p className="muted">{t('booking.loading')}</p>}
      {patients.error && <p className="alert" role="alert">{t('patients.loadError')}</p>}
      {!patients.loading && !patients.error && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('dash.patient')}</th><th>{t('booking.phone')}</th><th>{t('patients.age')}</th>
                <th>{t('patients.visits')}</th><th>{t('report.surgeries')}</th><th>{t('patients.lastVisit')}</th><th>{t('patients.nextVisit')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.length === 0 && <tr><td colSpan="7" className="empty-cell">{t('patients.empty')}</td></tr>}
              {shown.map((p) => (
                <tr key={p.id}>
                  <td><button type="button" className="link-button" onClick={() => setSelected(p.id)}>{p.first_name} {p.last_name}</button></td>
                  <td dir="ltr">{p.phone_number}</td>
                  <td>{p.age ?? '-'}</td>
                  <td>{p.appointments}</td>
                  <td>{p.surgeries}</td>
                  <td>{dateOnly(p.last_visit, lang)}</td>
                  <td>{dateOnly(p.next_visit, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
