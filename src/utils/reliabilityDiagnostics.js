// Strict allowlist: never store URLs with queries, identifiers, response bodies or error messages.
const events = [];
const attempts = new Map();
const statuses = new Set(["IN_PROGRESS", "COMPLETED_LOCAL", "PENDING_SYNC", "SYNCING", "SYNCED", "SYNC_FAILED", "INTERRUPTED", "STORAGE_FAILED"]);
const apiPaths = new Set(["profiles", "patients", "game_results", "research_participants", "behavioral_sessions", "behavioral_task_sessions",
  "behavioral_trials", "behavioral_trial_derivations", "recommendation_decisions", "ml_experiments", "honey_mission_progress"]
  .map(table => "/rest/v1/" + table).concat(["/rest/v1/rpc/ensure_research_participant", "/auth/v1/user", "/auth/v1/token", "/auth/v1/logout", "/auth/v1/signup", "/auth/v1/health"]));
const random = () => (typeof crypto !== "undefined" && crypto.randomUUID?.()) || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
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
  let attemptId = null;
  if (input.attemptId) {
    if (!attempts.has(input.attemptId)) {
      if (attempts.size >= 256) attempts.delete(attempts.keys().next().value);
      attempts.set(input.attemptId, random());
    }
    attemptId = attempts.get(input.attemptId);
  }
  const number = (value) => Number.isFinite(value) && value >= 0 ? Math.round(value) : null;
  const error = input.error || {};
  const code = input.databaseErrorCode || error.code;
  const event = {
    deviceId: device(), attemptId,
    game: /^(SRT|PM|CBT|ARI|LB|DCCS)$/.test(input.game || "") ? input.game : null,
    mode: ["test", "training"].includes(input.mode) ? input.mode : null,
    stage: /^[a-z_.:-]{1,60}$/.test(input.stage || "") ? input.stage : "unknown",
    apiPath: input.apiPath || error.apiPath ? diagnosticApiPath(input.apiPath || error.apiPath) : null,
    httpStatus: number(input.httpStatus || error.httpStatus || error.status),
    databaseErrorCode: /^(?:[0-9A-Z]{5}|PGRST\d{3})$/.test(code || "") ? code : null,
    indexedDBErrorCode: ["AbortError", "QuotaExceededError", "SecurityError", "InvalidStateError", "UnknownError", "NotAllowedError"].includes(error.name) ? error.name : null,
    errorKind: input.kind === "auth" ? "auth" : input.kind === "storage" ? "storage" : "cloud",
    requestDurationMs: number(error.requestDurationMs ?? input.durationMs),
    retryCount: number(input.retryCount || 0),
    syncStatus: statuses.has(input.syncStatus) ? input.syncStatus : null,
    timestamp: new Date().toISOString(),
  };
  events.push(event);
  if (events.length > 200) events.shift();
  return event;
}
export const getReliabilityDiagnostics = () => events.map(event => ({ ...event }));
