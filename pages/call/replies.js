// Pure reply model. No AIUI imports (shared with simulator and node tests).
// The Deaf / hard-of-hearing user browses a short list of quick phrases and speaks one aloud
// (the glasses voice it via TTS). This is the "send" half of the conversation; captions are "receive".
//
// Keep phrases short so they read on the HUD and speak quickly. P2 stretch (not here):
// AI-suggested replies from the conversation via LanguageModel.

// Korean quick phrases for a Deaf / hard-of-hearing user speaking to hearing people in Korea.
// The glasses voice these aloud (TTS). Keep them short so they read on the HUD and speak quickly.
// First-contact disclosure comes first; then conversation control and common daily situations.
export const DEFAULT_PHRASES = [
  '저는 청각장애가 있어요. 안경 자막으로 읽고 있어요.',
  '네.',
  '아니요.',
  '감사합니다.',
  '조금 천천히 말씀해 주세요.',
  '다시 한번 말씀해 주시겠어요?',
  '글로 써 주시겠어요?',
  '잠시만요.',
  '얼마예요?',
  '도와주시겠어요?',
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
