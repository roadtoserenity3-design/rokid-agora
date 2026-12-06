# 보임 (Boim)

"보임" means *made visible* — speech and important sounds, made visible.

Live English captions and environmental sound alerts on Rokid glasses for Deaf and hard-of-hearing
users, with hands-free Korean voice replies. Built for the Physical AI Hackathon Korea 2026 (Agora × Rokid).

The wearer sees the other person's speech as captions in the HUD while keeping eye contact, and gets
a bright top-of-view alert for important sounds (a passing car, a siren). They can also reply hands-free:
browse a short list of quick Korean phrases and tap to have the glasses speak the chosen phrase aloud
(TTS), so the conversation goes both ways. It is an assistive aid, not a guarantee of complete captions
or hazard detection.

Language: captions are English (demo for the international event); the spoken quick-reply phrases are
Korean (the user is Deaf in Korea and replies to Korean speakers). Both are configurable.

## What this is

- A Rokid AIUI Ink mini-app (`app.json`, `app.js`, `pages/call/index.ink`) using the official
  monochrome-green design system (480×352, `#40ff5e` luminance ladder).
- Caption pipeline with rolling lines, interim text, and optional speaker labels.
- Environmental sound-alert zone (P1).
- Written from the official AIUI skill docs and the Agora×Rokid reference patterns (not copied).

## Priorities

- P0 English live captions (speech → HUD). The core. "Receive".
- P1 environmental sound alerts (car / siren). Assistive; detection accuracy is UNVERIFIED.
- P1 two-way reply: quick phrases spoken aloud via TTS. "Send".
- P2 speaker direction, names, translation, AI-suggested replies.

## Interaction (temple touchpad)

- Caption mode (default): tap toggles listening; swipe opens the reply picker.
- Reply mode: swipe changes the phrase, tap speaks it (TTS), back returns to captions.
- Emergency alerts (offline / sound) show in both modes.

## Providers (`configuration.js`)

- `local` (default): on-device `SpeechRecognition` (AIUI `speech` runtime). No backend. Most reliable.
- `agora`: Agora voice session + the Node backend under `server/` for a real cloud connection.
  Needs an Agora Global project with Conversational AI + Signaling + duplex WHIP and a published
  pipeline. The transcript relay is a seam to finish (see `server/README.md`).

## Run

Shared logic smoke test (verified here):

```sh
npm test        # node --test on the pure caption/sound/engine logic
```

HUD logic review in a browser (not device evidence):

```sh
npx serve .     # then open /sim/  (any static server works)
```

On real glasses (user step):

1. `cp configuration.js configuration.local.js` and fill values. `configuration.local.js` is gitignored.
2. For `agora`: `cp server/.env.example server/.env`, fill credentials, run the backend.
3. Pack the AIUI app to `.aix`, upload at https://aiui-global.rokid.com/, sync to paired glasses.
4. Tap to start. Speak English. Captions appear; tap/temple-tap toggles listening.

## Verification status

- Verified here: the pure UI logic (captions rolling, interim→final, speaker heuristic, sound
  preemption/expiry, status transitions) via `npm test` and the browser simulator.
- NOT verified here (device/credentials needed, user steps): on-device `SpeechRecognition` event
  shape, real caption latency/accuracy, Agora cloud transcripts, and real sound-event detection.
  See `../hackathon-kit-main-rokid/workspace/2026-physical-ai-hackathon-korea/demo.md` for the
  independent expected (S1–S5) to check against.

## Secrets

Never commit `.env`, `configuration.local.js`, or any App Certificate / key. See `.gitignore`.
