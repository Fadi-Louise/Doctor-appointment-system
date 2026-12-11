import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { playChime, showSystemNotification, unlockAudio } from '../notify.js';
import { personName } from '../localize.js';
import { formatDateTime } from '../format.js';

const NotificationContext = createContext(null);
const POLL_MS = { doctor: 2500, admin: 30000 };
const BANNER_MS = 12000;

export function useNotifications() {
  return useContext(NotificationContext);
}

// Reads the pending booking requests for the signed-in doctor or admin
async function fetchPending(role, doctorIdRef) {
  const headers = { Accept: 'application/json' };
  if (role === 'doctor') {
    if (doctorIdRef.current == null) {
      const me = await fetch('/api/auth/me', { credentials: 'same-origin', headers });
      if (!me.ok) throw new Error('Not signed in');
      doctorIdRef.current = (await me.json()).id;
    }
    const response = await fetch(`/api/doctors/dashboard/${doctorIdRef.current}/pending`, {
      credentials: 'same-origin',
      headers,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return { pending: await response.json(), dashboard: null };
  }
  const response = await fetch('/api/admin/overview', { credentials: 'same-origin', headers });
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);
  const overview = await response.json();
  const pending = (overview.appointments ?? [])
    .filter((a) => a.status === 'pending')
    .map((a) => ({ id: a.id, appointment_datetime: a.appointment_datetime, type: a.type, patient: a.Patient, doctor: a.Doctor }));
  return { pending, dashboard: null };
}

// Polls for pending requests once for the whole app, so the bell, the banner and the dashboard share one source
export function NotificationProvider({ role, children }) {
  const { t } = useLanguage();
  const enabled = role === 'doctor' || role === 'admin';
  const [pending, setPending] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [banner, setBanner] = useState(null);
  const [soundOn, setSoundOn] = useState(false);
  const soundRef = useRef(false);
  const tRef = useRef(t);
  const seenRef = useRef(null);
  const checkRef = useRef(null);

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  useEffect(() => {
    if (!enabled) {
      seenRef.current = null;
      setPending([]);
      setDashboard(null);
      setBanner(null);
      return undefined;
    }
    const baseTitle = document.title.replace(/^\(\d+\)\s*/, '');
    const doctorIdRef = { current: null };
    let active = true;
    let checking = false;
    let timer = null;

    const clearTimer = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };

    const schedule = () => {
      if (active && document.visibilityState === 'visible') {
        timer = window.setTimeout(check, POLL_MS[role]);
      }
    };

    async function check() {
      if (!active || checking || document.visibilityState === 'hidden') return;
      clearTimer();
      checking = true;
      try {
        const { pending: list, dashboard: data } = await fetchPending(role, doctorIdRef);
        if (!active) return;
        const ids = new Set(list.map((p) => p.id));
        const fresh = seenRef.current ? list.filter((p) => !seenRef.current.has(p.id)) : [];
        seenRef.current = ids;
        document.title = ids.size > 0 ? `(${ids.size}) ${baseTitle}` : baseTitle;
        setPending(list);
        if (data) setDashboard(data);
        if (fresh.length > 0) {
          const who = fresh.length === 1 ? personName(fresh[0].patient) : `${fresh.length} ${tRef.current('alerts.newRequests')}`;
          if (soundRef.current) playChime();
          showSystemNotification(tRef.current('alerts.newRequest'), who);
          setBanner({ key: Date.now(), who });
          if (role === 'doctor') {
            const response = await fetch(`/api/doctors/dashboard/${doctorIdRef.current}`, {
              credentials: 'same-origin',
              headers: { Accept: 'application/json' },
              cache: 'no-store',
            });
            if (!response.ok) throw new Error(`Request failed: ${response.status}`);
            const refreshedDashboard = await response.json();
            if (active) setDashboard(refreshedDashboard);
          }
        }
      } catch {
        // Keep the last known data; the next poll will retry.
      } finally {
        checking = false;
        schedule();
      }
    }

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        clearTimer();
        check();
      } else {
        clearTimer();
      }
    };

    checkRef.current = check;
    seenRef.current = null;
    check();
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      clearTimer();
      window.removeEventListener('focus', refreshWhenVisible);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      checkRef.current = null;
      document.title = baseTitle;
    };
  }, [enabled, role]);

  useEffect(() => {
    if (!banner) return undefined;
    const timer = setTimeout(() => setBanner(null), BANNER_MS);
    return () => clearTimeout(timer);
  }, [banner]);

  const refresh = useCallback(() => checkRef.current?.(), []);
  const dismissBanner = useCallback(() => setBanner(null), []);

  const value = useMemo(() => ({
    role, enabled, pending, dashboard, banner, soundOn, setSoundOn, refresh, dismissBanner,
  }), [role, enabled, pending, dashboard, banner, soundOn, refresh, dismissBanner]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

function BellIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

const targetFor = (role, id) => (role === 'doctor' ? `/appointments/${id}` : '/admin');
const listFor = (role) => (role === 'doctor' ? '/dashboard' : '/admin');

export function NotificationBell() {
  const { t, lang } = useLanguage();
  const notifications = useNotifications();
  const [open, setOpen] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!notifications?.enabled) return null;
  const { role, pending, soundOn, setSoundOn } = notifications;
  const bellLabel = `${t('bell.open')}${pending.length ? ` (${pending.length} ${t('bell.pending')})` : ''}`;

  async function toggleSound() {
    if (soundOn) {
      setSoundOn(false);
      return;
    }
    const ok = await unlockAudio();
    setBlocked(!ok);
    setSoundOn(ok);
    if (ok) playChime();
  }

  if (role === 'doctor') {
    return (
      <div className="bell-wrap">
        <Link to="/dashboard#booking-notifications" className="bell-btn" aria-label={bellLabel} title={bellLabel}>
          <BellIcon />
          {pending.length > 0 && <span className="bell-badge">{pending.length > 99 ? '99+' : pending.length}</span>}
        </Link>
      </div>
    );
  }

  return (
    <div className="bell-wrap" ref={wrapRef}>
      <button
        type="button"
        className="bell-btn"
        aria-label={bellLabel}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        <BellIcon />
        {pending.length > 0 && <span className="bell-badge">{pending.length > 99 ? '99+' : pending.length}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="region" aria-label={t('bell.title')}>
          <div className="bell-panel-head">
            <strong>{t('bell.title')}</strong>
            <button type="button" className={`bell-sound${soundOn ? ' is-on' : ''}`} aria-pressed={soundOn} onClick={toggleSound}>
              {soundOn ? t('alerts.soundOn') : t('alerts.enableSound')}
            </button>
          </div>
          {blocked && <p className="alert" role="alert">{t('alerts.blocked')}</p>}
          {pending.length === 0 ? (
            <p className="muted bell-empty">{t('bell.empty')}</p>
          ) : (
            <ul className="bell-list">
              {pending.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <Link to={targetFor(role, item.id)} onClick={() => setOpen(false)}>
                    <strong>{personName(item.patient)}</strong>
                    <small>{formatDateTime(item.appointment_datetime, lang)}</small>
                    {item.type === 'surgery' && <span className="badge badge-surgery">{t('report.surgery')}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {role === 'admin' && (
            <Link to={listFor(role)} className="bell-all" onClick={() => setOpen(false)}>{t('bell.viewAll')}</Link>
          )}
        </div>
      )}
    </div>
  );
}

// Banner shown under the header when a new request arrives; it hides itself after a few seconds
export function NotificationBar() {
  const { t } = useLanguage();
  const notifications = useNotifications();
  if (!notifications?.banner) return null;
  const { banner, role, dismissBanner } = notifications;

  return (
    <div className="notice-bar" role="status" aria-live="polite">
      <div className="container notice-bar-inner">
        <BellIcon />
        <span><strong>{t('bell.newBanner')}</strong> {banner.who}</span>
        <Link to={listFor(role)} className="btn btn-sm btn-secondary" onClick={dismissBanner}>{t('bell.view')}</Link>
        <button type="button" className="notice-bar-close" aria-label={t('bell.dismiss')} onClick={dismissBanner}>×</button>
      </div>
    </div>
  );
}
