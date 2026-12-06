// Pure caption model. No AIUI imports so the browser simulator and node tests can reuse it.
// Accumulates recognized speech into a small set of rolling lines with optional speaker turns.
//
// Diarization note: on-device speech recognition does not identify speakers. When speakerLabels
// is on, we apply a heuristic (a long gap MAY mark a new speaker). This is a visual aid only and
// its label accuracy is UNVERIFIED. Turn off speakerLabels to fall back to plain rolling captions.

export function createCaptionModel({ maxLines = 3, turnGapMs = 2500, speakerLabels = true } = {}) {
  let lines = [];          // finalized: [{ id, speaker, text }]
  let interim = null;      // { speaker, text } | null
  let lastFinalAt = 0;
  let currentSpeaker = 'A';
  let nextId = 1;

  function speakerFor(now) {
    if (!speakerLabels) return '';
    if (lastFinalAt && now - lastFinalAt > turnGapMs) {
      currentSpeaker = currentSpeaker === 'A' ? 'B' : 'A';
    }
    return currentSpeaker;
  }

  return {
    setInterim(text) {
      const t = (text || '').trim();
      interim = t ? { speaker: speakerLabels ? currentSpeaker : '', text: t } : null;
    },
    pushFinal(text, { now = Date.now(), speaker } = {}) {
      const t = (text || '').trim();
      if (!t) return;
      const spk = speaker != null ? speaker : speakerFor(now);
      lines.push({ id: nextId++, speaker: spk, text: t });
      if (lines.length > maxLines) lines = lines.slice(-maxLines);
      lastFinalAt = now;
      interim = null;
    },
    clear() {
      lines = [];
      interim = null;
      lastFinalAt = 0;
      currentSpeaker = 'A';
    },
    getState() {
      return {
        lines: lines.map((l) => ({ ...l })),
        interim: interim ? { ...interim } : null,
      };
    },
  };
}
