// ASR provider seam. Returns a controller: { start(), stop() }.
// Callbacks: onInterim(text), onFinal(text), onState({ status, error }).
//
//   provider 'local' = on-device SpeechRecognition (AIUI 'speech' runtime). No backend. Default.
//   provider 'agora' = Agora voice session (real cloud connection). Transcript captioning uses the
//                      Node backend under server/ (token + Conversational AI + RTM relay).
//
// DEVICE-VERIFY (must confirm on real glasses before claiming PASS):
//   The AIUI 'speech' runtime lists SpeechRecognition but does not document its event shape.
//   The handler below follows the Web Speech shape defensively. If the device differs, adjust
//   onresult parsing here only. See docs: js.rokid.com/AIUI + goriri/rokid-aiui-demos apis.md.

export function createAsr(provider, handlers = {}) {
  if (provider === 'agora') return createAgoraAsr(handlers);
  return createLocalAsr(handlers);
}

function createLocalAsr({ onInterim, onFinal, onState } = {}) {
  let recognition = null;
  let running = false;

  let loggedShape = false;
  function parseResult(event) {
    // One-time log of the raw event shape so we can confirm/fix parsing on the real device
    // (the AIUI 'speech' runtime does not document SpeechRecognition's event shape).
    if (!loggedShape) {
      loggedShape = true;
      try {
        console.log('[boim] asr onresult keys:', Object.keys(event || {}).join(','),
          'resultIndex=', event && event.resultIndex,
          'resultsLen=', event && event.results && event.results.length);
      } catch {}
    }
    // Defensive: tolerate both indexed-result and simpler shapes.
    const results = event && event.results;
    if (!results) {
      if (event && typeof event.transcript === 'string') {
        console.log('[boim] asr flat transcript:', event.transcript, 'final=', !!event.isFinal);
        (event.isFinal ? onFinal : onInterim)?.(event.transcript);
      }
      return;
    }
    const start = typeof event.resultIndex === 'number' ? event.resultIndex : 0;
    for (let i = start; i < results.length; i++) {
      const res = results[i];
      const text = res && res[0] ? res[0].transcript : res && res.transcript;
      if (!text) continue;
      console.log('[boim] asr', res.isFinal ? 'final:' : 'interim:', text);
      if (res.isFinal) onFinal?.(text);
      else onInterim?.(text);
    }
  }

  return {
    async start(language = 'en-US') {
      try {
        const mod = await import('speech');
        const SpeechRecognition = mod.SpeechRecognition || globalThis.SpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.lang = language;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = parseResult;
        recognition.onerror = (e) => onState?.({ status: 'asr-error', error: e });
        recognition.onend = () => {
          // Keep listening across the runtime's segment boundaries while active.
          if (running) {
            try {
              recognition.start();
            } catch {}
          }
        };
        running = true;
        recognition.start();
        onState?.({ status: 'listening' });
      } catch (e) {
        onState?.({ status: 'asr-error', error: e });
      }
    },
    stop() {
      running = false;
      try {
        recognition?.stop();
      } catch {}
      onState?.({ status: 'idle' });
    },
  };
}

function createAgoraAsr({ onInterim, onFinal, onState } = {}) {
  // Seam for the real Agora cloud connection. Full captioning needs the backend under server/.
  // The voice session connects audio; recognized-speech transcripts are delivered by the backend
  // (ConvoAI + RTM). Wire configuration.backendURL + authorization() and complete transcript
  // subscription against your published pipeline. Until then this reports offline so the UI is honest.
  let voice = null;
  return {
    async start() {
      try {
        const { createAgoraVoiceSession, createHttpVoiceBackend } = await import(
          '@yodaos-pkg/agora-aiui-sdk/voice'
        );
        const configuration = (await import('../../configuration.js')).default;
        const backend = createHttpVoiceBackend({
          baseURL: configuration.backendURL,
          authorization: configuration.authorization,
        });
        voice = createAgoraVoiceSession({ backend, timeout: 30000 });
        voice.addEventListener?.('statechange', () => {
          const s = voice.getState?.();
          if (s?.error) onState?.({ status: 'offline', error: s.error });
          else onState?.({ status: 'listening' });
          // TODO(device): read recognized-speech transcripts from the backend RTM relay and
          // forward via onInterim/onFinal. See server/README notes and seoul-guide presentation.js.
        });
        await voice.start();
        onState?.({ status: 'listening' });
      } catch (e) {
        onState?.({ status: 'offline', error: e });
      }
    },
    stop() {
      try {
        voice?.stop();
      } catch {}
      onState?.({ status: 'idle' });
    },
  };
}
