import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { errorText, sendJson } from '../api.js';

const SLOT_LENGTHS = [10, 15, 20, 30, 45, 60, 90, 120];
const DEFAULT_PERIOD = { start: '09:00', end: '17:00' };
const MAX_PERIODS_PER_DAY = 4;
const emptyDays = () => Array.from({ length: 7 }, () => []);

// Turns the server's flat list into one list of periods per weekday (0 = Sunday)
function toDays(windows) {
  const days = emptyDays();
  windows.forEach((w) => days[w.weekday].push({ start: w.start_time, end: w.end_time }));
  return days;
}

function toWindows(days, slotMinutes) {
  return days.flatMap((periods, weekday) => periods.map((p) => ({
    weekday,
    start_time: p.start,
    end_time: p.end,
    slot_minutes: slotMinutes,
  })));
}

// Doctor-only editor for the days and times patients can book
export default function AvailabilityPanel({ doctorId }) {
  const { t, lang } = useLanguage();
  const [days, setDays] = useState(null);
  const [slotMinutes, setSlotMinutes] = useState(30);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const dayNames = useMemo(() => {
    const format = new Intl.DateTimeFormat(lang === 'ar' ? 'ar' : 'en-GB', { weekday: 'long' });
    // 2023-01-01 was a Sunday, so index 0 is Sunday
    return Array.from({ length: 7 }, (_, i) => format.format(new Date(2023, 0, 1 + i)));
  }, [lang]);

  useEffect(() => {
    let active = true;
    sendJson('GET', `/api/doctors/account/${doctorId}/availability`).then((response) => {
      if (!active) return;
      if (!response.ok) {
        setLoadError(true);
        return;
      }
      setDays(toDays(response.data.windows));
      if (response.data.windows[0]) setSlotMinutes(response.data.windows[0].slot_minutes);
    });
    return () => {
      active = false;
    };
  }, [doctorId]);

  if (loadError) return <p className="alert" role="alert">{t('hours.loadError')}</p>;
  if (!days) return <p className="muted">{t('hours.loading')}</p>;

  const change = (next) => {
    setDays(next);
    setFeedback(null);
  };
  const setDay = (index, periods) => change(days.map((d, i) => (i === index ? periods : d)));
  const toggleDay = (index) => setDay(index, days[index].length ? [] : [{ ...DEFAULT_PERIOD }]);
  const addPeriod = (index) => {
    const last = days[index][days[index].length - 1];
    const start = last ? last.end : DEFAULT_PERIOD.start;
    setDay(index, [...days[index], { start, end: start < '17:00' ? '17:00' : '23:00' }]);
  };
  const editPeriod = (index, position, field, value) =>
    setDay(index, days[index].map((p, i) => (i === position ? { ...p, [field]: value } : p)));
  const removePeriod = (index, position) => setDay(index, days[index].filter((_, i) => i !== position));
  const copyToAll = (index) => change(days.map(() => days[index].map((p) => ({ ...p }))));

  const save = async (event) => {
    event.preventDefault();
    for (const periods of days) {
      if (periods.some((p) => !p.start || !p.end || p.end <= p.start)) {
        setFeedback({ type: 'error', text: t('hours.invalidPeriod') });
        return;
      }
    }
    setSaving(true);
    setFeedback(null);
    const response = await sendJson('PUT', `/api/doctors/account/${doctorId}/availability`, {
      windows: toWindows(days, slotMinutes),
    });
    setSaving(false);
    if (!response.ok) {
      setFeedback({ type: 'error', text: errorText(response.data, t('hours.saveError')) });
      return;
    }
    setDays(toDays(response.data.windows));
    setFeedback({ type: 'ok', text: t('hours.saved') });
  };

  const hasHours = days.some((periods) => periods.length);

  return (
    <form className="card hours-card" onSubmit={save}>
      <h2 className="dash-heading">{t('hours.title')}</h2>
      <p className="muted">{t('hours.lead')}</p>

      <label className="hours-length">
        {t('hours.visitLength')}
        <select value={slotMinutes} onChange={(e) => { setSlotMinutes(Number(e.target.value)); setFeedback(null); }}>
          {SLOT_LENGTHS.map((m) => <option key={m} value={m}>{m} {t('hours.minutes')}</option>)}
        </select>
      </label>

      <div className="hours-list">
        {days.map((periods, index) => (
          <div key={index} className={periods.length ? 'hours-day is-open' : 'hours-day'}>
            <label className="hours-toggle">
              <input type="checkbox" checked={periods.length > 0} onChange={() => toggleDay(index)} />
              <span className="hours-day-name">{dayNames[index]}</span>
              {!periods.length && <span className="muted small">{t('hours.closed')}</span>}
            </label>
            {periods.length > 0 && (
              <div className="hours-periods">
                {periods.map((p, position) => (
                  <div className="hours-period" key={position}>
                    <input type="time" value={p.start} aria-label={t('hours.from')} onChange={(e) => editPeriod(index, position, 'start', e.target.value)} required />
                    <span aria-hidden="true">–</span>
                    <input type="time" value={p.end} aria-label={t('hours.to')} onChange={(e) => editPeriod(index, position, 'end', e.target.value)} required />
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => removePeriod(index, position)} aria-label={t('hours.remove')}>✕</button>
                  </div>
                ))}
                <div className="hours-row-actions">
                  {periods.length < MAX_PERIODS_PER_DAY && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => addPeriod(index)}>+ {t('hours.addPeriod')}</button>
                  )}
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => copyToAll(index)}>{t('hours.copyAll')}</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {!hasHours && <p className="alert" role="status">{t('hours.noneOpen')}</p>}
      {feedback && (
        <p className={feedback.type === 'ok' ? 'alert alert-success' : 'alert'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
          {feedback.text}
        </p>
      )}
      <button type="submit" className="btn btn-primary" disabled={saving}>
        {saving ? t('hours.saving') : t('hours.save')}
      </button>
    </form>
  );
}
