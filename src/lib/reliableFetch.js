import { diagnosticApiPath, recordReliabilityEvent } from "../utils/reliabilityDiagnostics";

export const API_REQUEST_TIMEOUT_MS = 20000;
// Bound each request, rather than racing the entire upload and leaving writes running.
// No transport retry: an uncertain write is reconciled by the idempotent outbox worker.
export async function reliableFetch(input, options = {}) {
  const started = Date.now();
  const controller = new AbortController();
  const parent = options.signal || input?.signal;
  const abort = () => controller.abort(parent?.reason);
  if (parent?.aborted) abort();
  else parent?.addEventListener("abort", abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, API_REQUEST_TIMEOUT_MS);
  const apiPath = diagnosticApiPath(input?.url || input);
  try {
    const response = await fetch(input, { ...options, signal: controller.signal });
    if (!response.ok) {
      const body = await response.clone().json().catch(() => ({}));
      recordReliabilityEvent({ stage: "api.response", apiPath, httpStatus: response.status,
        databaseErrorCode: body.code, durationMs: Date.now() - started, kind: response.status === 401 ? "auth" : "cloud" });
    }
    return response;
  } catch (error) {
    recordReliabilityEvent({ stage: timedOut ? "api.timeout" : "api.transport", apiPath, durationMs: Date.now() - started });
    if (timedOut) throw Object.assign(new Error("API request timed out"), { code: "RequestTimeout", requestDurationMs: Date.now() - started });
    throw error;
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener("abort", abort);
  }
}
