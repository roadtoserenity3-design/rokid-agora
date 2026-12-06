// Pure view engine composing captions + sound alerts + lifecycle into one view state.
// Shared by the glasses page (index.ink) and the browser simulator. No AIUI imports.
//
// status values consumed by the UI:
//   'ready'      idle or listening with nothing recognized yet
//   'listening'  an interim (partial) result is showing
//   'caption'    finalized caption lines are showing
//   'asr-error'  recognition/model failure (distinct glyph + label)
//   'offline'    backend / mic / connection failure (distinct glyph + label)

import { createCaptionModel } from './captions.js';
import { createSoundEventModel } from './sound-events.js';

export function createEngine(opts = {}) {
  const captions = createCaptionModel(opts.captions);
  const sounds = createSoundEventModel(opts.sounds);
  let phase = 'idle'; // idle | listening | asr-error | offline

  return {
    setPhase(p) {
      phase = p;
    },
    onInterim(text) {
      captions.setInterim(text);
    },
    onFinal(text, meta) {
      captions.pushFinal(text, meta);
    },
    triggerSound(type, now) {
      return sounds.trigger(type, now);
    },
    tick(now = Date.now()) {
      sounds.tick(now);
    },
    clearCaptions() {
      captions.clear();
    },
    reset() {
      captions.clear();
      sounds.clear();
      phase = 'idle';
    },
    getView(now = Date.now()) {
      const cap = captions.getState();
      const sound = sounds.getState();
      let status;
      if (phase === 'asr-error') status = 'asr-error';
      else if (phase === 'offline') status = 'offline';
      else if (cap.interim) status = 'listening';
      else if (cap.lines.length) status = 'caption';
      else status = 'ready';
      return { status, phase, lines: cap.lines, interim: cap.interim, sound };
    },
  };
}
