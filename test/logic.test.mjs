// Smoke tests for the pure shared logic. Run: node --test
// These verify the caption/sound/engine behavior that the demo contract (demo.md) depends on.
// They do NOT verify on-device ASR, Agora, or real sound detection (separate seams).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCaptionModel } from '../pages/call/captions.js';
import { createSoundEventModel } from '../pages/call/sound-events.js';
import { createReplyModel } from '../pages/call/replies.js';
import { createEngine } from '../pages/call/engine.js';

test('captions roll to at most maxLines, newest kept', () => {
  const m = createCaptionModel({ maxLines: 3, speakerLabels: false });
  let t = 1000;
  for (const s of ['one', 'two', 'three', 'four']) m.pushFinal(s, { now: (t += 100) });
  const { lines } = m.getState();
  assert.equal(lines.length, 3);
  assert.deepEqual(lines.map((l) => l.text), ['two', 'three', 'four']);
});

test('interim is replaced by final', () => {
  const m = createCaptionModel({ speakerLabels: false });
  m.setInterim('hello wor');
  assert.equal(m.getState().interim.text, 'hello wor');
  m.pushFinal('hello world');
  assert.equal(m.getState().interim, null);
  assert.equal(m.getState().lines.at(-1).text, 'hello world');
});

test('speaker heuristic flips after a long gap only', () => {
  const m = createCaptionModel({ speakerLabels: true, turnGapMs: 2500 });
  m.pushFinal('first', { now: 0 });
  m.pushFinal('still same', { now: 1000 }); // gap < 2500 => same speaker
  m.pushFinal('other person', { now: 5000 }); // gap > 2500 => flip
  const s = m.getState().lines.map((l) => l.speaker);
  assert.equal(s[0], 'A');
  assert.equal(s[1], 'A');
  assert.equal(s[2], 'B');
});

test('speakerLabels off => no labels', () => {
  const m = createCaptionModel({ speakerLabels: false });
  m.pushFinal('hi', { now: 0 });
  assert.equal(m.getState().lines[0].speaker, '');
});

test('sound: safety alert not replaced by non-safety; expires after ttl', () => {
  const s = createSoundEventModel({ ttlMs: 4000 });
  assert.equal(s.trigger('car', 0), true);
  assert.equal(s.trigger('doorbell', 1000), false); // non-safety cannot replace live safety
  assert.equal(s.getState().type, 'car');
  s.tick(4500);
  assert.equal(s.getState(), null); // expired
  assert.equal(s.trigger('doorbell', 5000), true);
  assert.equal(s.getState().type, 'doorbell');
});

test('engine status transitions: ready -> listening -> caption', () => {
  const e = createEngine({ captions: { speakerLabels: false } });
  assert.equal(e.getView().status, 'ready'); // idle, nothing
  e.setPhase('listening');
  assert.equal(e.getView().status, 'ready'); // listening but no text yet
  e.onInterim('hel');
  assert.equal(e.getView().status, 'listening'); // interim present
  e.onFinal('hello');
  assert.equal(e.getView().status, 'caption'); // finalized line
});

test('engine negative control: silence keeps ready, no hallucinated text', () => {
  const e = createEngine({ captions: { speakerLabels: false } });
  e.setPhase('listening');
  e.onInterim(''); // empty / silence
  const v = e.getView();
  assert.equal(v.status, 'ready');
  assert.equal(v.lines.length, 0);
  assert.equal(v.interim, null);
});

test('engine error states are distinct from ready', () => {
  const e = createEngine();
  e.setPhase('asr-error');
  assert.equal(e.getView().status, 'asr-error');
  e.setPhase('offline');
  assert.equal(e.getView().status, 'offline');
});

test('reply model: closed by default, wraps around, tracks speaking', () => {
  const r = createReplyModel({ phrases: ['Yes.', 'No.', 'Thank you.'] });
  assert.equal(r.isOpen(), false);
  r.open();
  assert.equal(r.current(), 'Yes.');
  r.move(-1); // wrap to last
  assert.equal(r.current(), 'Thank you.');
  r.move(1); // wrap to first
  assert.equal(r.current(), 'Yes.');
  r.setSpeaking('Yes.');
  assert.equal(r.getState().speaking, 'Yes.');
  r.clearSpeaking();
  assert.equal(r.getState().speaking, null);
});

test('engine reply mode: mode flips, move ignored while closed', () => {
  const e = createEngine({ replies: { phrases: ['Yes.', 'No.'] } });
  assert.equal(e.getView().mode, 'caption');
  e.moveReply(1); // ignored while closed
  e.openReplies();
  assert.equal(e.getView().mode, 'reply');
  assert.equal(e.currentReply(), 'Yes.');
  e.moveReply(1);
  assert.equal(e.currentReply(), 'No.');
  e.closeReplies();
  assert.equal(e.getView().mode, 'caption');
});
