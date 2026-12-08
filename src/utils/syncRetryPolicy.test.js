import { canRetrySync, planSyncRetry, retryAfterMilliseconds } from "./syncRetryPolicy";
test("Retry-After supports seconds and HTTP dates; jitter never precedes the server deadline", () => {
  expect(retryAfterMilliseconds("90", 0)).toBe(90000);
  expect(retryAfterMilliseconds("Thu, 01 Jan 1970 00:02:00 GMT", 30000)).toBe(90000);
  const plan = planSyncRetry({ httpStatus: 429, retryAfterMs: 90000 }, {}, { now: 1000, random: () => 0 });
  expect(plan).toMatchObject({ retryClass: "retryable_failed", nextRetryAt: 91000, retryCount: 1 });
  expect(canRetrySync(plan, true, 90999)).toBe(false);
});
test("auth and permanent errors retain records without an automatic retry loop", () => {
  for (const error of [{ httpStatus: 403 }, { code: "23503" }, { code: "AccountIsolationError" }, { message: "Behavioral integrity: changed source" }]) {
    const plan = planSyncRetry(error);
    expect(plan.retryClass).toBe("permanent_failed"); expect(canRetrySync(plan, false)).toBe(false);
  }
  expect(planSyncRetry({ httpStatus: 401 }).retryClass).toBe("auth_required");
  expect(planSyncRetry({ message: "Behavioral integrity: private source mismatch" }).lastErrorCode).toBe("BehavioralIntegrityError");
  expect(planSyncRetry(new Error("unknown"), { retryCount: 4 }).retryClass).toBe("permanent_failed");
});
test("transient failures recover with bounded exponential jitter independent of stimulus RNG", () => {
  const rng = jest.spyOn(Math, "random");
  expect(planSyncRetry({ code: "57014" }, { retryCount: 10 }).nextRetryAt).toBeGreaterThan(Date.now());
  expect(rng).not.toHaveBeenCalled(); rng.mockRestore();
  expect(planSyncRetry({ httpStatus: 503 }, {}, { now: 0, random: () => 0 }).nextRetryAt).toBe(22500);
  expect(planSyncRetry({ httpStatus: 503 }, {}, { now: 0, random: () => 1 }).nextRetryAt).toBe(37500);
  expect(planSyncRetry({ code: "", httpStatus: 0, message: "Error: API request timed out" }, { retryCount: 10 }))
    .toMatchObject({ retryClass: "retryable_failed", lastErrorCode: "RequestTimeout", lastHttpStatus: null });
  expect(planSyncRetry({ code: "", httpStatus: 0, message: "TypeError: Failed to fetch" }, { retryCount: 10 }).retryClass).toBe("retryable_failed");
});
