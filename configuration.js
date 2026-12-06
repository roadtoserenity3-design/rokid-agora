// Copy this to configuration.local.js and fill values there. configuration.local.js is gitignored.
// Never put an Agora App Certificate or any cloud API key in the agent. Keep secrets on the backend.
export default {
  // 'local'  = on-device SpeechRecognition (no backend, reliable fallback, default).
  // 'agora'  = Agora voice session + your Node backend (real cloud connection for captions).
  provider: 'local',

  // Caption language. This product targets English captions for Deaf / hard-of-hearing users.
  language: 'en-US',

  // Show A/B speaker labels. NOTE: on-device ASR has no diarization; labels are heuristic (UNVERIFIED).
  // Set false to fall back to plain 2-3 line rolling captions.
  speakerLabels: true,

  // Environmental sound alerts (P1). 'off' | 'mock' | 'real'.
  // 'mock' = manual/triggered alerts for demo (clearly not detection). 'real' = classifier (seam, see README).
  soundAlerts: 'mock',

  // Only used when provider === 'agora'. Reachable backend base URL (see server/).
  backendURL: 'http://YOUR_LAN_SERVER_IP:8787',
  async authorization() {
    // Replace in configuration.local.js with the same token as BACKEND_API_TOKEN in server/.env.
    return 'Bearer REPLACE_WITH_BACKEND_API_TOKEN';
  },
};
