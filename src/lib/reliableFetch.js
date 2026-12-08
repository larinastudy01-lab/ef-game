import { diagnosticApiPath, recordReliabilityEvent } from "../utils/reliabilityDiagnostics";
import { retryAfterMilliseconds } from "../utils/syncRetryPolicy";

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
  const requestId = `${started.toString(36)}-${++requestSequence}`;
  try {
    let response = await fetch(input, { ...options, signal: controller.signal });
    // fetch resolves at headers. Keep the deadline alive through body transfer;
    // otherwise a stalled JSON response can hold the entire outbox worker forever.
    if (typeof response.arrayBuffer === "function") {
      const bytes = await response.arrayBuffer();
      response = new Response([204, 205, 304].includes(response.status) || options.method === "HEAD" ? null : bytes,
        { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    if (!response.ok) {
      const body = await response.clone().json().catch(() => ({}));
      recordReliabilityEvent({ stage: "api.response", apiPath, httpStatus: response.status,
        databaseErrorCode: body.code, requestId, durationMs: Date.now() - started, kind: response.status === 401 ? "auth" : "cloud" });
      // PostgREST exposes the error body but discards response headers. Carry only
      // safe transport metadata through its ordinary error object, per request.
      if (apiPath.startsWith("/rest/") && response.headers && body && typeof body === "object" && !Array.isArray(body)) {
        return new Response(JSON.stringify({ ...body, _efTransport: { requestId, httpStatus: response.status,
          retryAfterMs: retryAfterMilliseconds(response.headers.get("Retry-After")), requestDurationMs: Date.now() - started } }),
        { status: response.status, statusText: response.statusText, headers: response.headers });
      }
    } else {
      recordReliabilityEvent({ stage: "api.response", apiPath, requestId, httpStatus: response.status, durationMs: Date.now() - started });
    }
    return response;
  } catch (error) {
    recordReliabilityEvent({ stage: timedOut ? "api.timeout" : "api.transport", apiPath, requestId, durationMs: Date.now() - started });
    if (timedOut) throw Object.assign(new Error("API request timed out"), { code: "RequestTimeout", requestDurationMs: Date.now() - started });
    throw error;
  } finally {
    clearTimeout(timer);
    parent?.removeEventListener("abort", abort);
  }
}
let requestSequence = 0;
