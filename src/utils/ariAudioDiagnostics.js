// Device-local technical telemetry only. No account, child, answers, URLs or tokens.
import { APP_VERSION } from "../config/appVersion";
import { diagnosticAlias, diagnosticDevice } from "./reliabilityDiagnostics";
const KEY = "ef-game:ari-audio-diagnostics:v1";
const LIMIT = 160;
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
  ImageLoadError: "Required image failed to load",
  ImageDecodeError: "Required image failed to decode",
  ImageTimeoutError: "Required image readiness timed out",
};
export function recordAriAudioDiagnostic(input = {}) {
  // Persist only this runtime's allowlisted events, never reserialize arbitrary stored input.
  events ||= [];
  const number = (value) => Number.isFinite(value) && value >= 0 ? Math.round(value * 100) / 100 : null;
  const name = Object.prototype.hasOwnProperty.call(messages, input.error?.name) ? input.error.name : input.error ? "AudioError" : null;
  const event = {
    deviceId: diagnosticDevice(), appVersion: APP_VERSION, ...platform(), sessionId: diagnosticAlias(input.sessionId, "session"),
    trialId: input.trialIndex ? diagnosticAlias(`${input.sessionId}:${input.trialIndex}`, "trial") : null,
    trialIndex: number(input.trialIndex), game: "ARI", mode: input.mode === "training" ? "training" : "test",
    assetId: /^[a-z0-9_-]{1,40}$/.test(input.assetId || "") ? input.assetId : null,
    stage: /^[a-z_]{1,40}$/.test(input.stage || "") ? input.stage : "unknown",
    resourceState: ["loading", "ready", "playing", "completed", "error"].includes(input.resourceState) ? input.resourceState : null,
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
