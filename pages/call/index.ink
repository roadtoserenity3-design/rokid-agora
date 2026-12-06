<script setup>
  import configuration from '../../configuration.js';
  import { createEngine } from './engine.js';
  import { createAsr } from './asr.js';
  import { createTts } from './tts.js';

  const STATUS_LABEL = {
    ready: 'Ready',
    listening: 'Listening',
    caption: 'Listening',
    'asr-error': 'Caption error',
    offline: 'No mic / Offline',
  };

  export default {
    data: {
      started: false,
      // top zone: emergency offline alert takes precedence over a sound alert
      topOffline: false,
      hasSound: false,
      soundLabel: '',
      soundSafety: false,
      // body: ASR (caption) error vs caption lines
      isError: false,
      l0: null, l1: null, l2: null,
      has0: false, has1: false, has2: false,
      cls0: 'prev', cls1: 'prev', cls2: 'cur',
      hasInterim: false, interimSpeaker: '', interimText: '',
      // reply mode (the "send" half)
      replyOpen: false,
      replyCurrent: '',
      replyIndex: '',
      speaking: false,
      // bottom status row
      showDot: false,
      dotFast: false,
      statusLabel: 'Tap to start',
    },
    onLoad() {
      this.unloaded = false;
      this.engine = createEngine({
        captions: { maxLines: 3, speakerLabels: configuration.speakerLabels !== false },
      });
      this.asr = createAsr(configuration.provider, {
        onInterim: (t) => { this.engine.onInterim(t); this.render(); },
        onFinal: (t) => { this.engine.onFinal(t); this.render(); },
        onState: ({ status }) => {
          if (status === 'asr-error') this.engine.setPhase('asr-error');
          else if (status === 'offline') this.engine.setPhase('offline');
          else if (status === 'listening') this.engine.setPhase('listening');
          else this.engine.setPhase('idle');
          this.render();
        },
      });
      this.tts = createTts({
        onStart: (t) => { this.engine.setSpeaking(t); this.render(); },
        onEnd: () => { this.engine.clearSpeaking(); this.render(); },
        onError: () => { this.engine.clearSpeaking(); this.render(); },
      });
      this.ticker = setInterval(() => {
        if (this.unloaded) return;
        this.engine.tick();
        this.render();
      }, 200);
      this.render();
    },
    onUnload() {
      this.unloaded = true;
      clearInterval(this.ticker);
      this.asr && this.asr.stop();
    },
    onKeyUp(event) {
      if (this.unloaded) return;
      const code = event.code;
      const prevent = () => event.preventDefault && event.preventDefault();
      if (this.engine.repliesOpen()) {
        // Reply mode: swipe to browse phrases, tap to speak, back to close.
        if (code === 'ArrowUp' || code === 'ArrowDown') {
          prevent();
          this.engine.moveReply(code === 'ArrowUp' ? -1 : 1);
          this.render();
        } else if (code === 'GlobalHook' || code === 'Enter') {
          prevent();
          this.speakCurrent();
        } else if (code === 'Backspace') {
          prevent();
          this.engine.closeReplies();
          this.render();
        }
        return;
      }
      // Caption mode: swipe opens replies, tap toggles listening.
      if (code === 'ArrowUp' || code === 'ArrowDown') {
        prevent();
        this.engine.openReplies();
        this.render();
      } else if (code === 'GlobalHook' || code === 'Enter') {
        prevent();
        this.toggle();
      }
    },
    render() {
      const v = this.engine.getView();
      const lines = v.lines;
      const l0 = lines[0] || null;
      const l1 = lines[1] || null;
      const l2 = lines[2] || null;
      // Brightest = interim if present, else the newest finalized line.
      let lastIdx = -1;
      if (l2) lastIdx = 2; else if (l1) lastIdx = 1; else if (l0) lastIdx = 0;
      const curFinal = v.interim ? -1 : lastIdx;
      const topOffline = v.status === 'offline';
      this.setData({
        topOffline,
        hasSound: !!v.sound && !topOffline,
        soundLabel: v.sound ? v.sound.label : '',
        soundSafety: !!(v.sound && v.sound.safety),
        isError: v.status === 'asr-error',
        l0, l1, l2,
        has0: !!l0, has1: !!l1, has2: !!l2,
        cls0: curFinal === 0 ? 'cur' : 'prev',
        cls1: curFinal === 1 ? 'cur' : 'prev',
        cls2: curFinal === 2 ? 'cur' : 'prev',
        hasInterim: !!v.interim,
        interimSpeaker: v.interim ? v.interim.speaker : '',
        interimText: v.interim ? v.interim.text : '',
        replyOpen: v.mode === 'reply',
        replyCurrent: v.reply ? v.reply.current : '',
        replyIndex: v.reply ? (v.reply.cursor + 1) + ' / ' + v.reply.phrases.length : '',
        speaking: !!(v.reply && v.reply.speaking),
        showDot: v.status === 'ready' || v.status === 'listening' || v.status === 'caption',
        dotFast: v.status === 'listening',
        statusLabel: topOffline ? '' : this.started ? (STATUS_LABEL[v.status] || '') : 'Tap to start',
      });
    },
    toggle() {
      if (this.started) this.pause();
      else this.start();
    },
    start() {
      this.started = true;
      this.asr.start(configuration.language || 'en-US');
      this.render();
    },
    pause() {
      this.started = false;
      this.asr && this.asr.stop();
      this.engine.setPhase('idle');
      this.render();
    },
    // Reply mode: open the phrase picker, speak the selected phrase, close.
    openReplies() {
      this.engine.openReplies();
      this.render();
    },
    speakCurrent() {
      const text = this.engine.currentReply();
      if (text) this.tts.speak(text);
    },
    closeReplies() {
      this.engine.closeReplies();
      this.render();
    },
    // Demo helper for soundAlerts: 'mock'. Bind to a gesture or call from tools if desired.
    mockSound(type) {
      this.engine.triggerSound(type || 'car');
      this.render();
    },
  };
</script>

<page class="screen">
  <view ink:if="{{topOffline}}" class="top-alert">
    <text class="top-alert-glyph">&#9650;</text>
    <text class="top-alert-label">No mic / Offline</text>
  </view>
  <view ink:elif="{{hasSound}}" class="alert {{soundSafety ? 'alert-safety' : ''}}">
    <text class="alert-mark">{{soundSafety ? '!' : '•'}}</text>
    <text class="alert-label">{{soundLabel}}</text>
  </view>

  <view class="body">
    <view ink:if="{{replyOpen}}" class="reply" catchtap="speakCurrent">
      <text class="reply-head">{{speaking ? 'Speaking…' : 'Reply · tap to speak'}}</text>
      <text class="reply-phrase {{speaking ? 'on' : ''}}">{{replyCurrent}}</text>
      <text class="reply-meta">{{replyIndex}} · swipe to change · back to close</text>
    </view>
    <view ink:elif="{{isError}}" class="error-row">
      <text class="err-glyph">&#9650;</text>
      <text class="err-text">Caption error</text>
    </view>
    <view ink:else class="lines">
      <view ink:if="{{has0}}" class="line {{cls0}}">
        <text ink:if="{{l0.speaker}}" class="spk">{{l0.speaker}}</text>
        <text class="cap">{{l0.text}}</text>
      </view>
      <view ink:if="{{has1}}" class="line {{cls1}}">
        <text ink:if="{{l1.speaker}}" class="spk">{{l1.speaker}}</text>
        <text class="cap">{{l1.text}}</text>
      </view>
      <view ink:if="{{has2}}" class="line {{cls2}}">
        <text ink:if="{{l2.speaker}}" class="spk">{{l2.speaker}}</text>
        <text class="cap">{{l2.text}}</text>
      </view>
      <view ink:if="{{hasInterim}}" class="line interim">
        <text ink:if="{{interimSpeaker}}" class="spk">{{interimSpeaker}}</text>
        <text class="cap">{{interimText}}</text>
      </view>
    </view>
  </view>

  <view class="status" catchtap="toggle">
    <text ink:if="{{showDot}}" class="dot {{dotFast ? 'fast' : ''}}">&#9679;</text>
    <text class="status-label">{{statusLabel}}</text>
  </view>
</page>

<style>
  .screen {
    width: 100%;
    height: 100vh;
    box-sizing: border-box;
    padding: 12px 16px;
    flex-direction: column;
    background-color: #000000;
    color: rgba(64, 255, 94, 0.72);
    --g100: #40ff5e;
    --g72: rgba(64, 255, 94, 0.72);
    --g48: rgba(64, 255, 94, 0.48);
    --g24: rgba(64, 255, 94, 0.24);
    --g12: rgba(64, 255, 94, 0.12);
  }

  /* top: emergency offline/mic alert — most prominent, spans the top */
  .top-alert {
    flex-direction: row;
    align-items: center;
    justify-content: center;
    align-self: stretch;
    gap: 12px;
    min-height: 44px;
    padding: 6px 16px;
    border-width: 2px;
    border-style: solid;
    border-color: var(--g100);
    border-radius: 6px;
    flex-shrink: 0;
  }
  .top-alert-glyph { font-size: 26px; color: var(--g100); }
  .top-alert-label {
    font-size: 22px; font-weight: 700; letter-spacing: 0.04em;
    text-transform: uppercase; color: var(--g100);
  }

  /* top: environmental sound alert (bigger than before) */
  .alert {
    flex-direction: row;
    align-items: center;
    align-self: center;
    gap: 10px;
    min-height: 32px;
    padding: 5px 18px;
    border-width: 1px;
    border-style: solid;
    border-color: var(--g48);
    border-radius: 9999px;
    flex-shrink: 0;
  }
  .alert-safety { border-color: var(--g100); border-width: 2px; }
  .alert-mark { font-size: 18px; font-weight: 700; color: var(--g100); }
  .alert-label {
    font-size: 17px; font-weight: 600; letter-spacing: 0.06em;
    text-transform: uppercase; color: var(--g100);
  }

  /* body: captions / errors */
  .body { width: 100%; flex: 1; min-height: 0; justify-content: flex-end; }
  .lines { width: 100%; flex-direction: column; gap: 8px; }
  .line { width: 100%; flex-direction: row; align-items: baseline; gap: 10px; }
  .spk {
    font-size: 12px; font-weight: 500; letter-spacing: 0.06em;
    color: var(--g48); flex-shrink: 0;
  }
  .cap { flex: 1; font-size: 22px; line-height: 27px; font-weight: 500; }
  .line.cur .cap { color: var(--g100); }
  .line.prev .cap { color: var(--g72); }
  .line.interim .cap { color: var(--g48); }

  .error-row {
    flex-direction: row; align-items: center; gap: 10px;
    padding: 8px 10px;
    border-width: 1px; border-style: dashed; border-color: var(--g100);
    border-radius: 4px;
  }
  .error-row.warn { border-color: var(--g72); }
  .err-glyph { font-size: 18px; color: var(--g100); }
  .err-text { font-size: 16px; font-weight: 500; color: var(--g72); }

  /* reply mode: one phrase at a time, swipe to change, tap to speak */
  .reply { width: 100%; flex-direction: column; align-items: flex-start; gap: 6px; }
  .reply-head {
    font-size: 11px; font-weight: 500; letter-spacing: 0.08em;
    text-transform: uppercase; color: var(--g48);
  }
  .reply-phrase { width: 100%; font-size: 24px; line-height: 30px; font-weight: 600; color: var(--g72); }
  .reply-phrase.on { color: var(--g100); }
  .reply-meta { font-size: 11px; letter-spacing: 0.04em; color: var(--g48); }

  /* bottom: status */
  .status {
    width: 100%; flex-direction: row; align-items: center; gap: 8px;
    min-height: 20px; flex-shrink: 0;
  }
  .dot { font-size: 12px; color: var(--g100); }
  .dot.fast { color: var(--g100); }
  .status-label {
    font-size: 11px; font-weight: 500; letter-spacing: 0.08em;
    text-transform: uppercase; color: var(--g48);
  }
</style>
