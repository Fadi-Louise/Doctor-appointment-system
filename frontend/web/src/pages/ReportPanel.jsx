import { useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';
import { formatDateTime } from '../format.js';
import { localized } from './Surgery.jsx';

const pad = (n) => String(n).padStart(2, '0');
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;

function Metric({ value, label }) {
  return (
    <div className="card stat-card">
      <div className="stat-value">{value}</div>
      <div>{label}</div>
    </div>
  );
}

export default function ReportPanel({ doctorId, doctorName }) {
  const { t, lang } = useLanguage();
  const [period, setPeriod] = useState('week');
  const [date, setDate] = useState(today);
  const report = useApi(`/api/doctors/account/${doctorId}/report?period=${period}&date=${date}`);
  const data = report.data;
  const dayLabel = (value) => new Date(`${value}T00:00:00`).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const typeLabel = (a) => (a.type === 'surgery' ? `${t('report.surgery')}: ${a.surgery ? localized(a.surgery, 'name', lang) : ''}` : t('report.consultation'));

  const downloadCsv = () => {
    const head = [t('dash.when'), t('dash.patient'), t('booking.phone'), t('patients.email'), t('patients.age'), t('report.type'), t('dash.status'), t('dash.reason')];
    const rows = data.appointments.map((a) => [
      formatDateTime(a.appointment_datetime, lang),
      a.patient ? `${a.patient.first_name} ${a.patient.last_name}` : '',
      a.patient?.phone_number,
      a.patient?.email,
      a.patient?.age,
      typeLabel(a),
      t(`status.${a.status}`),
      a.reason,
    ]);
    const text = [head, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([`\ufeff${text}`], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `report-${data.from}-${data.to}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const peak = data ? Math.max(1, ...data.by_day.map((d) => d.total)) : 1;

  return (
    <div className="report">
      <div className="panel-head no-print">
        <h2 className="dash-heading">{t('report.title')}</h2>
        <div className="report-controls">
          <div className="segmented" role="group" aria-label={t('report.period')}>
            {['day', 'week', 'month'].map((value) => (
              <button type="button" key={value} className={period === value ? 'is-active' : ''} aria-pressed={period === value} onClick={() => setPeriod(value)}>
                {t(`report.${value}`)}
              </button>
            ))}
          </div>
          <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label={t('report.date')} />
          <button type="button" className="btn btn-secondary btn-sm" disabled={!data} onClick={() => window.print()}>{t('report.print')}</button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={!data} onClick={downloadCsv}>{t('report.csv')}</button>
        </div>
      </div>

      {report.loading && <p className="muted">{t('booking.loading')}</p>}
      {report.error && <p className="alert" role="alert">{t('report.loadError')}</p>}

      {data && (
        <div className="report-sheet">
          <header className="report-head">
            <h2>{t('report.sheetTitle')} — {doctorName}</h2>
            <p className="muted">
              {t(`report.${data.period}`)}: {dayLabel(data.from)}{data.from !== data.to && ` → ${dayLabel(data.to)}`} · {t('report.generated')} {formatDateTime(data.generated_at, lang)}
            </p>
          </header>

          <div className="stat-grid">
            <Metric value={data.totals.all} label={t('report.total')} />
            <Metric value={data.totals.completed} label={t('dash.completed')} />
            <Metric value={data.totals.scheduled} label={t('dash.scheduled')} />
            <Metric value={data.totals.pending} label={t('status.pending')} />
            <Metric value={data.totals.canceled} label={t('status.canceled')} />
            <Metric value={data.totals.consultations} label={t('report.consultations')} />
            <Metric value={data.totals.surgeries} label={t('report.surgeries')} />
            <Metric value={data.patients.unique} label={t('report.patients')} />
            <Metric value={data.patients.new} label={t('report.newPatients')} />
          </div>

          {data.busiest_day && (
            <p className="report-note">{t('report.busiest')}: <strong>{dayLabel(data.busiest_day.date)}</strong> ({data.busiest_day.total})</p>
          )}

          {data.by_day.length > 0 && (
            <div className="card report-chart">
              <h3>{t('report.perDay')}</h3>
              <ul className="bars">
                {data.by_day.map((day) => (
                  <li key={day.date}>
                    <span className="bar-label">{dayLabel(day.date)}</span>
                    <span className="bar-track"><span className="bar-fill" style={{ width: `${(day.total / peak) * 100}%` }} /></span>
                    <span className="bar-value">{day.total}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {data.surgeries_by_type.length > 0 && (
            <div className="card report-chart">
              <h3>{t('report.surgeriesByType')}</h3>
              <ul className="plain-list">
                {data.surgeries_by_type.map((s) => (
                  <li key={s.id}>{s.icon} {localized(s, 'name', lang)} — <strong>{s.count}</strong></li>
                ))}
              </ul>
            </div>
          )}

          <h3 className="dash-heading">{t('report.details')}</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('dash.when')}</th><th>{t('dash.patient')}</th><th>{t('booking.phone')}</th><th>{t('patients.age')}</th>
                  <th>{t('report.type')}</th><th>{t('dash.status')}</th><th>{t('dash.reason')}</th>
                </tr>
              </thead>
              <tbody>
                {data.appointments.length === 0 && <tr><td colSpan="7" className="empty-cell">{t('report.empty')}</td></tr>}
                {data.appointments.map((a) => (
                  <tr key={a.id}>
                    <td>{formatDateTime(a.appointment_datetime, lang)}</td>
                    <td>{a.patient ? `${a.patient.first_name} ${a.patient.last_name}` : '-'}</td>
                    <td dir="ltr">{a.patient?.phone_number ?? '-'}</td>
                    <td>{a.patient?.age ?? '-'}</td>
                    <td>{typeLabel(a)}</td>
                    <td>{t(`status.${a.status}`)}</td>
                    <td>{a.reason || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
