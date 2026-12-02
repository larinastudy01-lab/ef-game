import { buildTrainingActionCatalog, recordTrainingStageProgress, readTrainingStageProgress } from "./trainingStageProgress";
import { getPMMapSpanPlan } from "./trainingDifficulty";
import { getStorageDiagnostics } from "./storageDiagnostics";
import { allowedActionBoundary } from "../analytics/recommendation/actions";
import { boundedRecommendationRequest, RECOMMENDATION_TIMEOUT_MS } from "./recommendationRequest";

const result = (childId = "synthetic-a", stageId = "session-1-stage-1", stars = 2) => ({
  resultId: `${childId}-${stageId}`, child: { childId }, game: { gameId: "PM" },
  session: { mode: "training", status: "completed", difficulty: "easy" },
  summary: { stars }, createdAt: "2026-12-02T00:00:00Z",
  rawResult: { stageId, trainingLevel: 2, completed: true, nextDifficultyLevel: 3, nextMemorySpan: 4 },
});
beforeEach(() => localStorage.clear());

test.each(["SRT", "PM", "CBT", "DCCS", "ARI", "LB"])("%s independently credits only the durable stage, including zero stars", (gameId) => {
  const saved = { ...result(), game: { gameId }, summary: { stars: 0 } };
  recordTrainingStageProgress(saved);
  expect(readTrainingStageProgress("synthetic-a", "session-1-stage-1")).toMatchObject({ gameId, stars: 0, completed: true });
  expect(readTrainingStageProgress("synthetic-a", "session-1-stage-2")).toBeNull();
  expect(readTrainingStageProgress("synthetic-b", "session-1-stage-1")).toBeNull();
});
test.each(["in_progress", "interrupted", "abandoned"])("%s does not award progress", (status) => {
  const saved = result(); saved.session.status = status;
  expect(recordTrainingStageProgress(saved)).toBeNull();
  expect(localStorage.length).toBe(0);
});
test("unfinished training and assessment do not advance training", () => {
  const saved = result(); saved.rawResult.completed = false;
  expect(recordTrainingStageProgress(saved)).toBeNull();
  saved.rawResult.completed = true; saved.session.mode = "test";
  expect(recordTrainingStageProgress(saved)).toBeNull();
});
test("replay replaces latest stars without accumulating, and stale retry cannot overwrite it", () => {
  const first = result(); recordTrainingStageProgress(first); recordTrainingStageProgress(first);
  const latest = result(undefined, undefined, 1); latest.createdAt = "2026-12-02T01:00:00Z";
  recordTrainingStageProgress(latest); recordTrainingStageProgress(first);
  expect(readTrainingStageProgress("synthetic-a", "session-1-stage-1").stars).toBe(1);
  expect(localStorage.length).toBe(1);
});
test("durable acquisition recovers progress after its display projection fails", () => {
  expect(readTrainingStageProgress("synthetic-a", "session-1-stage-1", [result()])).toMatchObject({ stars: 2 });
});
test.each([1, 2, 3, 4, 5])("PM map level %s has one memory load", (level) => {
  expect(getPMMapSpanPlan(level)).toHaveLength(1);
  expect(getPMMapSpanPlan(level)[0]).toBeGreaterThanOrEqual(2);
});
test("PM accepts the analyzer's next span only inside the configured level", () => {
  expect(getPMMapSpanPlan(2, 4)).toEqual([4]);
  expect(getPMMapSpanPlan(2, 7)).toEqual([3]);
});
test("per-task difficulty survives UCB task selection without cross-task difficulty leakage", () => {
  const catalog = buildTrainingActionCatalog([result()], ["PM", "ARI"]);
  expect(catalog).toMatchObject([{ task_code: "PM", difficulty_level: 3 }, { task_code: "ARI", difficulty_level: 1 }]);
  const allowed = allowedActionBoundary(catalog, { allowed_tasks: ["PM"], task_difficulties: { PM: 3 } });
  expect(allowed).toHaveLength(1);
  expect(allowed[0].difficulty_level).toBe(3);
});
test("interrupted training cannot change a task's next difficulty", () => {
  const saved = result(); saved.session.status = "interrupted";
  expect(buildTrainingActionCatalog([saved], ["PM"])[0].difficulty_level).toBe(1);
});
test("storage diagnostics report aggregate usage without exposing IDs or answers", async () => {
  localStorage.setItem("private-child-key", "private-answer");
  const diagnostic = await getStorageDiagnostics();
  expect(diagnostic.localStorage.entries).toBe(1);
  expect(diagnostic.localStorage.approximateUtf16Bytes).toBeGreaterThan(0);
  expect(JSON.stringify(diagnostic)).not.toMatch(/private-child|private-answer/);
});
test("stalled recommendation settles at its deadline and can be retried", async () => {
  jest.useFakeTimers();
  const abortSignal = jest.fn(() => new Promise(() => {}));
  const pending = boundedRecommendationRequest({ abortSignal });
  const assertion = expect(pending).rejects.toMatchObject({ code: "RECOMMENDATION_TIMEOUT" });
  jest.advanceTimersByTime(RECOMMENDATION_TIMEOUT_MS);
  await assertion;
  expect(abortSignal.mock.calls[0][0].aborted).toBe(true);
  await expect(boundedRecommendationRequest(Promise.resolve("recovered"))).resolves.toBe("recovered");
  jest.useRealTimers();
});
