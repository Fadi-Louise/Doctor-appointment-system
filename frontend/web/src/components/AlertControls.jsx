import { useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { askNotificationPermission, notificationSupport, playChime, unlockAudio } from '../notify.js';

export default function AlertControls({ soundOn, onSoundChange }) {
  const { t } = useLanguage();
  const [permission, setPermission] = useState(notificationSupport());
  const [blocked, setBlocked] = useState(false);

  async function toggleSound() {
    if (soundOn) {
      onSoundChange(false);
      return;
    }
    const ok = await unlockAudio();
    setBlocked(!ok);
    onSoundChange(ok);
    if (ok) playChime();
  }

  async function testSound() {
    const ok = await unlockAudio();
    setBlocked(!ok);
    if (ok) playChime();
  }

  async function enableDesktop() {
    setPermission(await askNotificationPermission());
  }

  return (
    <div className="card alert-controls no-print" role="group" aria-label={t('alerts.title')}>
      <div>
        <h2 className="dash-heading">{t('alerts.title')}</h2>
        <p className="muted">{t('alerts.lead')}</p>
        {blocked && <p className="alert" role="alert">{t('alerts.blocked')}</p>}
        {permission === 'denied' && <p className="muted">{t('alerts.denied')}</p>}
      </div>
      <div className="decision-actions">
        <button type="button" className={`btn ${soundOn ? 'btn-primary' : 'btn-secondary'}`} aria-pressed={soundOn} onClick={toggleSound}>
          {soundOn ? t('alerts.soundOn') : t('alerts.enableSound')}
        </button>
        <button type="button" className="btn btn-secondary" onClick={testSound}>{t('alerts.testSound')}</button>
        {permission !== 'unsupported' && (
          <button type="button" className={`btn ${permission === 'default' ? 'btn-primary' : 'btn-secondary'}`} disabled={permission !== 'default'} onClick={enableDesktop}>
            {permission === 'granted' ? t('alerts.desktopOn') : t('alerts.enableDesktop')}
          </button>
        )}
      </div>
    </div>
  );
}
