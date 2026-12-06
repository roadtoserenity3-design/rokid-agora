# Backend (provider: 'agora')

The default product provider is `local` (on-device SpeechRecognition), which needs no backend.
Use this backend only when `configuration.provider === 'agora'` for a real Agora cloud connection.

What it must provide (follow the reference, do not copy a competitor's project):
1. Mint fresh Agora RTC tokens + distinct string identities per call.
2. Start/stop the Conversational AI agent for a published pipeline (`AGORA_PIPELINE_ID`).
3. Relay recognized-speech transcripts to the agent (Agora Signaling / RTM) so `asr.js` can
   forward them via `onFinal` / `onInterim`.

Prerequisites confirmed from the official guide (risk items for on-site provisioning):
- Agora Global project with Conversational AI Engine + Signaling (RTM) enabled.
- Duplex WHIP enabled for your project/region (must be requested from Agora).
- A published voice agent (pipeline) in Agent Studio.

Reference patterns (read, don't copy): shczhen/rokid-agora-seoul-guide (examples/server/agora.js,
caption-browser.js), docs.agora.io/en/ai/build/start-stop-agent.

Secrets: put real values in `server/.env` (gitignored). Keep the App Certificate on the backend.
The transcript relay is a seam to complete against your pipeline; until it is wired, `asr.js`
reports `offline` so the HUD stays honest.
