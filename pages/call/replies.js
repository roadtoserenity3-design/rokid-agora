// Pure reply model. No AIUI imports (shared with simulator and node tests).
// The Deaf / hard-of-hearing user browses a short list of quick phrases and speaks one aloud
// (the glasses voice it via TTS). This is the "send" half of the conversation; captions are "receive".
//
// Keep phrases short so they read on the HUD and speak quickly. P2 stretch (not here):
// AI-suggested replies from the conversation via LanguageModel.

export const DEFAULT_PHRASES = [
  'Yes.',
  'No.',
  'Thank you.',
  'Could you repeat that?',
  'One moment, please.',
  'Please speak a little slower.',
  'I am Deaf. I read captions on my glasses.',
];

export function createReplyModel({ phrases = DEFAULT_PHRASES } = {}) {
  const list = phrases.slice();
  let cursor = 0;
  let open = false;
  let speaking = null; // text currently being spoken, or null

  return {
    open() {
      open = true;
    },
    close() {
      open = false;
      speaking = null;
    },
    isOpen() {
      return open;
    },
    move(delta) {
      if (!open || list.length === 0) return;
      cursor = (cursor + delta + list.length) % list.length;
    },
    current() {
      return list[cursor];
    },
    setSpeaking(text) {
      speaking = text || null;
    },
    clearSpeaking() {
      speaking = null;
    },
    getState() {
      return {
        open,
        cursor,
        phrases: list.slice(),
        current: list[cursor],
        speaking,
      };
    },
  };
}
