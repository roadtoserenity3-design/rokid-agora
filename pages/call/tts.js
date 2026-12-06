// Text-to-speech provider seam. Speaks the user's chosen phrase aloud so a hearing person hears it.
// Uses only AIUI-runtime APIs confirmed in the skill docs: wx.speech.playTTS and the 'speech'
// module's speechSynthesis. Returns { speak(text), onEnd? }.
//
// DEVICE-VERIFY: confirm which path your glasses expose and that audio routes to the speaker.

export function createTts({ onStart, onEnd, onError, lang = 'ko-KR' } = {}) {
  return {
    async speak(text) {
      const say = (text || '').trim();
      if (!say) return;
      onStart?.(say);
      // Prefer the wx speech helper when present.
      try {
        const wx = (await import('wx')).default;
        if (wx && wx.speech && typeof wx.speech.playTTS === 'function') {
          wx.speech.playTTS(say);
          // No end event is documented for playTTS; approximate completion by length.
          setTimeout(() => onEnd?.(say), Math.min(6000, 600 + say.length * 60));
          return;
        }
      } catch {}
      // Fall back to Web speech synthesis exposed by the AIUI 'speech' runtime.
      try {
        const mod = await import('speech');
        const utterance = new mod.SpeechSynthesisUtterance(say);
        utterance.lang = lang;
        if ('onend' in utterance) utterance.onend = () => onEnd?.(say);
        else setTimeout(() => onEnd?.(say), Math.min(6000, 600 + say.length * 60));
        mod.speechSynthesis.speak(utterance);
      } catch (e) {
        onError?.(e);
        onEnd?.(say);
      }
    },
  };
}
