let audioContext;

function getContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioContext = audioContext || new Ctx();
  return audioContext;
}

// Browsers only start audio after a user gesture, so call this from a click handler first.
export async function unlockAudio() {
  const ctx = getContext();
  if (ctx && ctx.state === 'suspended') await ctx.resume();
  return Boolean(ctx) && ctx.state === 'running';
}

// Two-tone chime generated in the browser, so no audio file is needed.
export function playChime() {
  const ctx = getContext();
  if (!ctx || ctx.state !== 'running') return false;
  const start = ctx.currentTime;
  [[880, 0], [1318.5, 0.22], [880, 0.5], [1318.5, 0.72]].forEach(([freq, offset]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.4, start + offset + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start + offset);
    osc.stop(start + offset + 0.4);
  });
  return true;
}

export function notificationSupport() {
  return typeof Notification !== 'undefined' ? Notification.permission : 'unsupported';
}

export async function askNotificationPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission !== 'default') return Notification.permission;
  return Notification.requestPermission();
}

export function showSystemNotification(title, body) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, tag: 'medsync-booking', renotify: true });
  } catch {
    // Some mobile browsers only allow notifications through a service worker.
  }
}
