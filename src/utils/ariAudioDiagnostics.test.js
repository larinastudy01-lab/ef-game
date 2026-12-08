import { getAriAudioDiagnostics, recordAriAudioDiagnostic } from "./ariAudioDiagnostics";
import { recordReliabilityEvent } from "./reliabilityDiagnostics";
import { APP_VERSION } from "../config/appVersion";
test("diagnostics alias identifiers, normalize errors and exclude secrets/answers/URLs", () => {
  const originalRandom = jest.spyOn(Math, "random");
  const event = recordAriAudioDiagnostic({ sessionId: "child-sensitive_ARI_test", trialIndex: 3, assetId: "test01_cat",
    error: new DOMException("Bearer secret-token https://api.invalid?token=secret child@example.com", "NotAllowedError"),
    selectedTarget: "sensitive-answer", token: "secret-token", url: "https://api.invalid?token=secret" });
  expect(JSON.stringify(event)).not.toMatch(/secret|sensitive|example.com|https:|Bearer/);
  expect(event.errorName).toBe("NotAllowedError"); expect(event.errorMessage).toBe("Playback requires user activation");
  expect(recordAriAudioDiagnostic({ sessionId: "child-sensitive_ARI_test", trialIndex: 3 }).trialId).toBe(event.trialId);
  expect(getAriAudioDiagnostics().length).toBeGreaterThan(0);
  expect(originalRandom).not.toHaveBeenCalled(); originalRandom.mockRestore();
  const sync = recordReliabilityEvent({ sessionId: "child-sensitive_ARI_test", stage: "raw.sync" });
  expect(sync.deviceId).toBe(event.deviceId); expect(sync.sessionId).toBe(event.sessionId);
  expect(event.appVersion).toBe(APP_VERSION);
});
test("a full local storage cannot turn diagnostics into an audio failure", () => {
  const spy = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
  expect(() => recordAriAudioDiagnostic({ stage: "decoded" })).not.toThrow(); spy.mockRestore();
});
