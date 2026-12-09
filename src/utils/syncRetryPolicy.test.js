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
  expect(planSyncRetry(new Error("unknown"), { retryCount: 4 }).retryClass).toBe("unexpected_failed");
});
test("transient failures recover with bounded exponential jitter independent of stimulus RNG", () => {
  const rng = jest.spyOn(Math, "random");
  expect(planSyncRetry({ code: "57014" }, { retryCount: 10 })).toMatchObject({ retryClass: "retry_exhausted", nextRetryAt: null });
  expect(rng).not.toHaveBeenCalled(); rng.mockRestore();
  expect(planSyncRetry({ httpStatus: 503 }, {}, { now: 0, random: () => 0 }).nextRetryAt).toBe(22500);
  expect(planSyncRetry({ httpStatus: 503 }, {}, { now: 0, random: () => 1 }).nextRetryAt).toBe(37500);
  expect(planSyncRetry({ code: "", httpStatus: 0, message: "Error: API request timed out" }, { retryCount: 10 }))
    .toMatchObject({ retryClass: "retry_exhausted", lastErrorCode: "RequestTimeout", lastHttpStatus: null });
  expect(planSyncRetry({ code: "", httpStatus: 0, message: "TypeError: Failed to fetch" }, { retryCount: 10 }).retryClass).toBe("retry_exhausted");
});

test("Safari fetch errors are recoverable; a programming TypeError is not a network error", () => {
  expect(planSyncRetry(new TypeError("Load failed"))).toMatchObject({ retryClass: "retryable_failed", failureKind: "network" });
  expect(planSyncRetry(new TypeError("Cannot read properties of undefined"))).toMatchObject({ retryClass: "unexpected_failed", failureKind: "runtime" });
});
test("CAS single-row conflicts are recoverable but authentication and schema errors are not", () => {
  expect(planSyncRetry({ code: "SyncWriteConflict", httpStatus: 406 }).retryClass).toBe("retryable_failed");
  expect(planSyncRetry({ code: "PGRST116", httpStatus: 406 }).retryClass).toBe("permanent_failed");
});
test("all transient classes stop after five attempts without becoming permission failures", () => {
  for (const error of [{ httpStatus: 503 }, { httpStatus: 0 }, { httpStatus: 429 }, { code: "57014" }]) {
    let state;
    for (let count = 1; count <= 5; count++) {
      state = planSyncRetry(error, state);
      expect(state.retryClass).toBe(count === 5 ? "retry_exhausted" : "retryable_failed");
    }
    expect(canRetrySync(state, false)).toBe(false);
    expect(state.nextRetryAt).toBeNull();
  }
});
