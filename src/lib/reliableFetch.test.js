import { API_REQUEST_TIMEOUT_MS, reliableFetch } from "./reliableFetch";
import { getReliabilityDiagnostics } from "../utils/reliabilityDiagnostics";

const originalFetch = global.fetch;
afterEach(() => { global.fetch = originalFetch; jest.useRealTimers(); });

test("request timeout aborts the actual transport without starting a duplicate write", async () => {
  jest.useFakeTimers();
  let actualSignal;
  global.fetch = jest.fn((input, options) => new Promise((resolve, reject) => {
    actualSignal = options.signal;
    options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
  }));
  const pending = reliableFetch("https://example.invalid/rest/v1/game_results", { method: "POST", body: "private" });
  const rejected = expect(pending).rejects.toMatchObject({ code: "RequestTimeout" });
  jest.advanceTimersByTime(API_REQUEST_TIMEOUT_MS);
  await rejected;
  expect(actualSignal.aborted).toBe(true);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

test.each([401, 403, 409, 429, 500, 503])("HTTP %s is reported without response content", async status => {
  const response = { ok: false, status, clone: () => ({ json: async () => ({ code: "57014", message: "PRIVATE" }) }) };
  global.fetch = jest.fn().mockResolvedValue(response);
  expect(await reliableFetch("https://example.invalid/rest/v1/game_results?patient_id=PRIVATE")).toBe(response);
  const event = getReliabilityDiagnostics().at(-1);
  expect(event).toMatchObject({ httpStatus: status, databaseErrorCode: "57014", apiPath: "/rest/v1/game_results" });
  expect(JSON.stringify(event)).not.toContain("PRIVATE");
});
test("the deadline also aborts a body stalled after successful response headers", async () => {
  jest.useFakeTimers();
  global.fetch = jest.fn((input, options) => Promise.resolve({ ok: true, status: 200,
    arrayBuffer: () => new Promise((resolve, reject) => options.signal.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))) }));
  const pending = reliableFetch("https://example.invalid/rest/v1/game_results");
  const rejected = expect(pending).rejects.toMatchObject({ code: "RequestTimeout" });
  await Promise.resolve();
  jest.advanceTimersByTime(API_REQUEST_TIMEOUT_MS);
  await rejected; expect(global.fetch).toHaveBeenCalledTimes(1);
});
