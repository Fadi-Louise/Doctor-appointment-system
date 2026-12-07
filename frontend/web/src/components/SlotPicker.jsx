import { useEffect, useRef } from 'react';
import { useLanguage } from '../i18n.jsx';
import { useApi } from '../api.js';

const pad = (n) => String(n).padStart(2, '0');
export const todayString = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Date and time chooser driven by the doctor's own opening hours. The server decides which times are
// open, taken or already over, so the page never disagrees with the booking check.
export default function SlotPicker({ slug, day, setDay, time, setTime }) {
  const { t, lang } = useLanguage();
  const availability = useApi(`/api/public/doctors/${encodeURIComponent(slug)}/availability?date=${day}`);
  const picked = useRef(false);

  const data = availability.data;
  const ready = !availability.loading && !availability.error && data?.date === day;
  const slots = ready ? data.slots : [];
  const booked = new Set(ready ? data.booked : []);
  const passed = new Set(ready ? data.passed : []);
  const freeCount = slots.filter((slot) => !booked.has(slot) && !passed.has(slot)).length;
  const nextDate = ready && freeCount === 0 ? data.next_date : null;

  const chooseDay = (value, byUser = true) => {
    if (byUser) picked.current = true;
    setDay(value);
    setTime('');
  };

  // First visit: jump to the next day with a free time when today has none left
  useEffect(() => {
    if (nextDate && !picked.current) {
      picked.current = true;
      setDay(nextDate);
      setTime('');
    }
  }, [nextDate, setDay, setTime]);

  const formatDay = (value) => new Date(`${value}T00:00:00`).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long',
  });

  let message = null;
  if (ready && slots.length === 0) message = t(data.scheduled ? 'booking.dayClosed' : 'booking.noHoursYet');
  else if (ready && freeCount === 0) message = t(passed.size === slots.length ? 'booking.dayOver' : 'booking.dayFull');

  return (
    <div className="slot-section">
      <label>
        {t('booking.when')}
        <input type="date" min={todayString()} value={day} onChange={(e) => e.target.value && chooseDay(e.target.value)} required />
      </label>
      {availability.loading && <p className="muted small" role="status">{t('booking.checking')}</p>}
      {availability.error && <p className="alert" role="alert">{t('booking.availabilityError')}</p>}
      {message && (
        <div className="alert" role="status">
          <p>{message}</p>
          {nextDate && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => chooseDay(nextDate)}>
              {t('booking.nextDay')}: {formatDay(nextDate)}
            </button>
          )}
        </div>
      )}
      <div className="slot-grid" role="group" aria-label={t('booking.when')}>
        {slots.map((slot) => {
          const isTaken = booked.has(slot);
          const isPassed = !isTaken && passed.has(slot);
          const selected = time === slot;
          const classes = ['slot', isTaken && 'slot-taken', isPassed && 'slot-passed', selected && 'slot-selected'].filter(Boolean).join(' ');
          return (
            <button
              type="button"
              key={slot}
              className={classes}
              disabled={isTaken || isPassed}
              aria-pressed={selected}
              onClick={() => setTime(selected ? '' : slot)}
            >
              {selected && <span className="slot-check" aria-hidden="true">✓</span>}
              <span className="slot-time">{slot}</span>
              {isTaken && <span className="slot-tag">{t('booking.slotTaken')}</span>}
              {isPassed && <span className="slot-tag">{t('booking.slotPassed')}</span>}
            </button>
          );
        })}
      </div>
      {passed.size > 0 && freeCount > 0 && <p className="muted small">{t('booking.passedHint')}</p>}
      <p className={time ? 'slot-summary chosen' : 'slot-summary'} role="status">
        {time ? <>{t('booking.selectedTime')}: <strong>{time}</strong> ✓</> : t('booking.noTimeYet')}
      </p>
      <div className="slot-legend">
        <span><i className="legend-dot legend-free" />{t('booking.slotFree')}</span>
        <span><i className="legend-dot legend-taken" />{t('booking.slotTaken')}</span>
        <span><i className="legend-dot legend-selected" />{t('booking.slotSelected')}</span>
      </div>
    </div>
  );
}
