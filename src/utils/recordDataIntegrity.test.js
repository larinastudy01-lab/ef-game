import { recordDataIntegrity } from "./recordDataIntegrity";
import { describeRecord, taskHistory } from "./professionalMetrics";
const base = { gameKey: "ARI", type: "test", raw: { status: "completed", payload: { syncState: { gameResult: "saved", researchHierarchy: "verified", expectedTrialCount: 2, verifiedTrialCount: 2 } } }, trials: [{ isCorrect: true }, { isCorrect: false }] };
test("quality pass is independent of a pending or missing cloud hierarchy", () => {
  const pending = { ...base, raw: { ...base.raw, payload: { syncState: { ...base.raw.payload.syncState, researchHierarchy: "pending", verifiedTrialCount: null } } } };
  expect(describeRecord(pending).status.tone).toBe("success");
  expect(describeRecord(pending).dataIntegrity.eligibleForFormal).toBe(false);
  expect(taskHistory([pending], "ARI").latest).toBeNull();
  expect(recordDataIntegrity(base, 2)).toMatchObject({ key: "verified", eligibleForFormal: true });
  expect(recordDataIntegrity({ ...base, raw: { ...base.raw, __cloudIntegrity: { status: "missing", trialCount: 1 } } }, 2).eligibleForFormal).toBe(false);
});
test("legacy, technical interruption, and local mirrors never become complete formal assessments", () => {
  expect(recordDataIntegrity({ raw: { status: "completed" } }, 20).key).toBe("legacy_unknown");
  expect(recordDataIntegrity({ ...base, raw: { ...base.raw, audioPlaybackFailure: true } }, 2).key).toBe("technical_interruption");
  expect(recordDataIntegrity({ ...base, sourceTable: "localStorage:old" }, 2).eligibleForFormal).toBe(false);
  expect(recordDataIntegrity({ ...base, raw: { ...base.raw, protocol: { totalTrials: 20 } } }, 2).key).toBe("missing_records");
  expect(recordDataIntegrity({ ...base, raw: { ...base.raw, __cloudIntegrity: { status: "unavailable" } } }, 2).eligibleForFormal).toBe(false);
});
