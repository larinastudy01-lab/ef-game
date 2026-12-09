// Queue metadata only. Never consumes the random stream used by game stimuli.
let sequence = 0;
const entropy = () => {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) return crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
  sequence += 1;
  return ((Date.now() + sequence * 2654435761) >>> 0) / 4294967296;
};
export function retryAfterMilliseconds(value, now = Date.now()) {
  if (value == null || value === "") return 0;
  if (/^\d+(?:\.\d+)?$/.test(String(value))) return Math.max(0, Number(value) * 1000);
  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - now) : 0;
}
export const MAX_AUTOMATIC_SYNC_ATTEMPTS = 5;
export function planSyncRetry(error = {}, previous = {}, { now = Date.now(), random = entropy } = {}) {
  const retryCount = (previous.retryCount || 0) + 1;
  const status = Number(error.httpStatus ?? error.status ?? error._efTransport?.httpStatus);
  // PostgREST deliberately clears code/name for client fetch errors. Preserve
  // timeout/network classification without persisting its message or stack.
  const timeout = /API request timed out/.test(error.message || "");
  const network = status === 0 || /^(?:TypeError: (?:Failed to fetch|fetch failed|Load failed)|NetworkError:)/.test(error.message || "")
    || (error.name === "TypeError" && /^(Failed to fetch|fetch failed|Load failed|Network request failed)$/.test(error.message || ""));
  const code = String(error.code || (timeout ? "RequestTimeout" : network ? "NetworkUnavailable" : ""));
  const auth = status === 401 || ["SessionExpired", "PGRST301", "PGRST303"].includes(code);
  const permanent = status === 403 || ["AccountIsolationError", "42501", "23502", "23503", "23514", "22P02", "PGRST202", "PGRST204"].includes(code)
    || /^Behavioral integrity:/.test(error.message || "")
    || (status >= 400 && status < 500 && ![401, 408, 409, 429].includes(status) && code !== "SyncWriteConflict");
  const transient = timeout || network || [408, 409, 429].includes(status) || status >= 500 || ["RequestTimeout", "DatabaseSyncFailed", "57014", "40001", "40P01"].includes(code)
    || /^(08|53)/.test(code) || code === "SyncWriteConflict" || error.name === "AbortError";
  const retryClass = auth ? "auth_required" : permanent ? "permanent_failed"
    : !transient ? "unexpected_failed" : retryCount >= MAX_AUTOMATIC_SYNC_ATTEMPTS ? "retry_exhausted" : "retryable_failed";
  const delay = Math.min(300000, 30000 * 2 ** Math.min(retryCount - 1, 4)) * (0.75 + random() * 0.5);
  const retryAfterMs = Math.max(0, Number(error.retryAfterMs ?? error._efTransport?.retryAfterMs) || 0);
  return { retryCount, retryClass, serverRetryAt: retryAfterMs ? now + retryAfterMs : null,
    nextRetryAt: retryClass === "retryable_failed" ? now + Math.ceil(Math.max(Math.min(300000, delay), retryAfterMs)) : null,
    lastAttemptAt: new Date(now).toISOString(), lastErrorCode: /^Behavioral integrity:/.test(error.message || "") ? "BehavioralIntegrityError" : /^[A-Za-z0-9_]{1,48}$/.test(code) ? code : "CloudRequestFailed",
    lastHttpStatus: status >= 100 && status <= 599 ? status : null,
    failureKind: auth ? "auth" : permanent ? "permission_or_data" : timeout ? "timeout" : network ? "network"
      : status >= 500 ? "server" : transient ? "transient" : "runtime" };
}
export const canRetrySync = (entry, respectBackoff = true, now = Date.now()) =>
  !["permanent_failed", "auth_required", "retry_exhausted", "unexpected_failed"].includes(entry.retryClass)
    && !(entry.serverRetryAt > now) && (!respectBackoff || !(entry.nextRetryAt > now));
