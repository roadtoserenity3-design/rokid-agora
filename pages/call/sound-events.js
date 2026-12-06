// Pure environmental-sound-alert model. No AIUI imports (shared with simulator and node tests).
// Shows one alert at a time in the HUD top zone. Safety sounds preempt non-safety ones.
//
// Safety note: this is an assistive awareness cue, not a hazard-detection guarantee. Detection
// accuracy is reported separately (see demo contract S3) and stays UNVERIFIED until validated.

export const SOUND_TYPES = {
  car: { label: 'Car', icon: 'car', safety: true },
  siren: { label: 'Siren', icon: 'siren', safety: true },
  name: { label: 'Name called', icon: 'bell', safety: false },
  doorbell: { label: 'Doorbell', icon: 'bell', safety: false },
};

export function createSoundEventModel({ ttlMs = 4000 } = {}) {
  let active = null; // { type, label, icon, safety, at, until }

  return {
    trigger(type, now = Date.now()) {
      const def = SOUND_TYPES[type];
      if (!def) return false;
      // A live safety alert is not replaced by a non-safety one.
      if (active && active.safety && !def.safety && now < active.until) return false;
      active = { type, ...def, at: now, until: now + ttlMs };
      return true;
    },
    tick(now = Date.now()) {
      if (active && now >= active.until) active = null;
    },
    getState() {
      return active ? { ...active } : null;
    },
    clear() {
      active = null;
    },
  };
}
