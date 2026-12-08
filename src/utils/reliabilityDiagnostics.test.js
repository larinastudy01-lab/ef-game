import { diagnosticApiPath, getReliabilityDiagnostics, recordReliabilityEvent } from "./reliabilityDiagnostics";

test("diagnostics discard identities, credentials, raw content and URL query parameters", () => {
  const privateValue = "PRIVATE-OWNER-CHILD-TOKEN-ANSWER";
  const event = recordReliabilityEvent({ attemptId: privateValue, ownerId: privateValue, token: privateValue,
    game: "PM", mode: "test", stage: "raw.sync", apiPath: "https://example.invalid/rest/v1/game_results?patient_id=" + privateValue,
    error: { code: "57014", message: privateValue, details: privateValue, httpStatus: 500 },
    durationMs: 0, syncStatus: "SYNC_FAILED", retryCount: 2, raw: privateValue });
  expect(JSON.stringify(event)).not.toContain(privateValue);
  expect(event).toMatchObject({ apiPath: "/rest/v1/game_results", databaseErrorCode: "57014", httpStatus: 500, requestDurationMs: 0, retryCount: 2 });
  expect(recordReliabilityEvent({ attemptId: privateValue }).attemptId).toBe(event.attemptId);
  expect(diagnosticApiPath("/rest/v1/" + privateValue)).toBe("/other");
});

test("diagnostic history is bounded and returned values cannot alter retained evidence", () => {
  for (let index = 0; index < 250; index++) recordReliabilityEvent({ stage: "api.response" });
  const snapshot = getReliabilityDiagnostics();
  expect(snapshot).toHaveLength(200);
  snapshot[0].stage = "modified";
  expect(getReliabilityDiagnostics()[0].stage).toBe("api.response");
});
