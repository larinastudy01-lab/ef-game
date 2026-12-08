import { APP_VERSION } from "../config/appVersion";
// Strict allowlist: never store URLs with queries, identifiers, response bodies or error messages.
const events = [];
const attempts = new Map();
const statuses = new Set(["IN_PROGRESS", "COMPLETED_LOCAL", "PENDING_SYNC", "SYNCING", "SYNCED", "SYNC_FAILED", "INTERRUPTED", "STORAGE_FAILED"]);
const apiPaths = new Set(["profiles", "patients", "game_results", "research_participants", "behavioral_sessions", "behavioral_task_sessions",
  "behavioral_trials", "behavioral_trial_derivations", "recommendation_decisions", "ml_experiments", "honey_mission_progress"]
  .map(table => "/rest/v1/" + table).concat(["/rest/v1/rpc/ensure_research_participant", "/auth/v1/user", "/auth/v1/token", "/auth/v1/logout", "/auth/v1/signup", "/auth/v1/health"]));
let aliasSequence = 0;
const random = () => (typeof crypto !== "undefined" && crypto.randomUUID?.()) || `${Date.now().toString(36)}-${++aliasSequence}`;
const apiStatistics = { requests: 0, failures: 0, timeouts: 0, durations: [] };
const alias = (id, kind) => {
  if (!id) return null;
  const key = `${kind}:${id}`;
  if (!attempts.has(key)) {
    if (attempts.size >= 1024) attempts.delete(attempts.keys().next().value);
    attempts.set(key, random());
  }
  return attempts.get(key);
};
function platform() {
  const ua = navigator.userAgent || "";
  const browser = ua.match(/(?:Edg|Chrome|Version|Firefox)\/[\d.]+/)?.[0] || "unknown";
  const os = ua.match(/(?:CPU (?:iPhone )?OS|Windows NT|Android|Mac OS X) [\d_.]+/)?.[0] || "unknown";
  return { browser, os };
}
let deviceId;
function device() {
  if (!deviceId) {
    try {
      const stored = window.localStorage.getItem("ef-game:diagnostic-device:v1");
      deviceId = /^[a-f0-9-]{36}$/.test(stored || "") ? stored : random();
      window.localStorage.setItem("ef-game:diagnostic-device:v1", deviceId);
    } catch { deviceId ||= random(); }
  }
  return deviceId;
}
export function diagnosticApiPath(value) {
  try {
    const path = new URL(String(value), "https://diagnostic.invalid").pathname;
    return apiPaths.has(path) ? path : "/other";
  } catch { return "/other"; }
}
export function recordReliabilityEvent(input = {}) {
  const attemptId = alias(input.attemptId, "attempt");
  const number = (value) => Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  const error = input.error || {};
  const code = input.databaseErrorCode || error.code;
  const event = {
    deviceId: device(), attemptId, appVersion: APP_VERSION, ...platform(),
    sessionId: alias(input.sessionId, "session"), resultId: alias(input.resultId, "result"), trialId: alias(input.trialId, "trial"),
    requestId: alias(input.requestId || error._efTransport?.requestId, "request"),
    game: /^(SRT|PM|CBT|ARI|LB|DCCS)$/.test(input.game || "") ? input.game : null,
    mode: ["test", "training"].includes(input.mode) ? input.mode : null,
    stage: /^[a-z_.:-]{1,60}$/.test(input.stage || "") ? input.stage : "unknown",
    apiPath: input.apiPath || error.apiPath ? diagnosticApiPath(input.apiPath || error.apiPath) : null,
    httpStatus: number(input.httpStatus || error.httpStatus || error.status),
    databaseErrorCode: /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(code || "") ? code : null,
    indexedDBErrorCode: input.kind === "storage" && ["AbortError", "QuotaExceededError", "SecurityError", "InvalidStateError", "UnknownError", "NotAllowedError"].includes(error.name) ? error.name : null,
    errorKind: input.kind === "auth" ? "auth" : input.kind === "storage" ? "storage" : "cloud",
    failureCode: ["BehavioralIntegrityError", "AccountIsolationError", "CloudRequestFailed", "RequestTimeout", "SessionExpired"].includes(input.failureCode) ? input.failureCode : null,
    requestDurationMs: number(error.requestDurationMs ?? input.durationMs),
    retryCount: number(input.retryCount || 0),
    queueLength: number(input.queueLength),
    syncStatus: statuses.has(input.syncStatus) ? input.syncStatus : null,
    timestamp: new Date().toISOString(),
  };
  events.push(event);
  if (["api.response", "api.transport", "api.timeout"].includes(event.stage)) {
    apiStatistics.requests += 1;
    if (event.httpStatus >= 400 || event.stage !== "api.response") apiStatistics.failures += 1;
    if (event.stage === "api.timeout") apiStatistics.timeouts += 1;
    if (event.requestDurationMs !== null) { apiStatistics.durations.push(event.requestDurationMs); if (apiStatistics.durations.length > 1000) apiStatistics.durations.shift(); }
  }
  if (events.length > 200) events.shift();
  return event;
}
export const getReliabilityDiagnostics = () => events.map(event => ({ ...event }));
export { alias as diagnosticAlias, device as diagnosticDevice };
export const getReliabilityStatistics = () => {
  const samples = [...apiStatistics.durations].sort((a,b) => a-b), percentile = p => samples.length ? samples[Math.ceil(samples.length*p)-1] : null;
  return { requests: apiStatistics.requests, failures: apiStatistics.failures, timeouts: apiStatistics.timeouts,
    errorRate: apiStatistics.requests ? apiStatistics.failures/apiStatistics.requests : null,
    latencySampleCount: samples.length, medianMs: percentile(.5), p95Ms: percentile(.95), maximumMs: samples.at(-1) ?? null };
};
