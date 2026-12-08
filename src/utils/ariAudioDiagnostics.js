// Device-local technical telemetry only. No account, child, answers, URLs or tokens.
const KEY = "ef-game:ari-audio-diagnostics:v1";
const DEVICE_KEY = "ef-game:audio-device:v1";
const LIMIT = 160;
let serial = 0;
const uuid = () => window.crypto?.randomUUID?.() || `audio-${Date.now().toString(36)}-${Math.round(performance.now() * 1000).toString(36)}-${++serial}`;
const aliases = new Map();
const alias = (value) => {
  if (!value) return null;
  if (!aliases.has(value)) {
    if (aliases.size >= 200) aliases.delete(aliases.keys().next().value);
    aliases.set(value, uuid());
  }
  return aliases.get(value);
};
let deviceId;
let events;
function storageRead(key) { try { return window.localStorage.getItem(key); } catch { return null; } }
function storageWrite(key, value) { try { window.localStorage.setItem(key, value); } catch { /* Diagnostics cannot stop acquisition. */ } }
function platform() {
  const ua = navigator.userAgent || "";
  return {
    browser: /(?:Edg|Chrome|Firefox)\/([\d.]+)/.exec(ua)?.[0] || /Version\/([\d.]+).*Safari/.exec(ua)?.[1] || "unknown",
    os: /(?:CPU(?: iPhone)? OS |Android |Windows NT |Mac OS X )([\d_.]+)/.exec(ua)?.[0] || "unknown",
  };
}
const messages = {
  NotAllowedError: "Playback requires user activation",
  AbortError: "Playback request aborted",
  NotSupportedError: "Audio format or API not supported",
  EncodingError: "Audio decoding failed",
  NetworkError: "Audio download failed",
  TimeoutError: "Audio operation timed out",
  PlaybackInterrupted: "Audio stopped before completion",
  BackgroundInterruption: "Assessment moved to background",
  InvalidStateError: "Audio runtime is not ready",
};
export function recordAriAudioDiagnostic(input = {}) {
  const stored = storageRead(DEVICE_KEY);
  deviceId ||= /^(?:[a-f0-9-]{36}|audio-[a-z0-9-]{1,70})$/.test(stored || "") ? stored : uuid();
  storageWrite(DEVICE_KEY, deviceId);
  // Persist only this runtime's allowlisted events, never reserialize arbitrary stored input.
  events ||= [];
  const number = (value) => Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  const name = Object.prototype.hasOwnProperty.call(messages, input.error?.name) ? input.error.name : input.error ? "AudioError" : null;
  const event = {
    deviceId, ...platform(), sessionId: alias(input.sessionId), trialId: input.trialIndex ? alias(`${input.sessionId}:${input.trialIndex}`) : null,
    trialIndex: number(input.trialIndex), game: "ARI", mode: input.mode === "training" ? "training" : "test",
    assetId: /^[a-z0-9_-]{1,40}$/.test(input.assetId || "") ? input.assetId : null,
    stage: /^[a-z_]{1,40}$/.test(input.stage || "") ? input.stage : "unknown",
    audioContextState: ["running", "suspended", "interrupted", "closed"].includes(input.contextState) ? input.contextState : "uninitialized",
    loadDurationMs: number(input.loadDurationMs), playRequestedAt: number(input.playRequestedAt), playbackStartedAt: number(input.playbackStartedAt),
    durationMs: number(input.durationMs), retryCount: number(input.retryCount || 0), httpStatus: number(input.httpStatus),
    errorName: name, errorMessage: name ? messages[name] || "Audio operation failed" : null,
    mediaErrorCode: number(input.mediaErrorCode), partiallyPlayed: Boolean(input.partiallyPlayed),
    storageResult: ["queued", "durable", "failed"].includes(input.storageResult) ? input.storageResult : null,
    interruptionReason: /^[a-z_]{1,50}$/.test(input.interruptionReason || "") ? input.interruptionReason : null,
    online: navigator.onLine, timestamp: new Date().toISOString(),
  };
  events.push(event);
  if (events.length > LIMIT) events.shift();
  storageWrite(KEY, JSON.stringify(events));
  return event;
}
export function getAriAudioDiagnostics() {
  // Saved events are already sanitized on write; return a copy for local support export.
  if (!events) { try { events = JSON.parse(storageRead(KEY) || "[]"); } catch { events = []; } }
  return Array.isArray(events) ? events.slice(-LIMIT).map(event => ({ ...event })) : [];
}
export function downloadAriAudioDiagnostics() {
  const url = URL.createObjectURL(new Blob([JSON.stringify({ version: "1.0.0", events: getAriAudioDiagnostics() }, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url; link.download = "ari-audio-diagnostics.json"; link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
