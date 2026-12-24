// Per-device feel of the touch controls. Never sent to the host.
const KEY = 'tailremote.feel';
export const FEEL_DEFAULTS = { speed: 1, fineAim: true, magnifier: true, swipes: true };

export function sanitizeFeel(raw) {
  const out = { ...FEEL_DEFAULTS };
  if (!raw || typeof raw !== 'object') return out;
  if (Number.isFinite(raw.speed)) out.speed = Math.max(0.5, Math.min(2, raw.speed));
  for (const name of ['fineAim', 'magnifier', 'swipes']) {
    if (typeof raw[name] === 'boolean') out[name] = raw[name];
  }
  return out;
}

function load() {
  try {
    return sanitizeFeel(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return { ...FEEL_DEFAULTS };
  }
}

export const feel = load();

export function setFeel(patch) {
  Object.assign(feel, sanitizeFeel({ ...feel, ...patch }));
  try {
    localStorage.setItem(KEY, JSON.stringify(feel));
  } catch {}
}
