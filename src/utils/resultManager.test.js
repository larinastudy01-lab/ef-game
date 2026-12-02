import { ALL_RESULTS_KEY, normalizeGameResult, saveUnifiedResult } from "./resultManager";
import { queueGameResult, reportResultStorageFailure } from "./resultSync";
import { awardTrainingCoins } from "./economyManager";
import { completeActiveRecommendation } from "../analytics/recommendation/onlineRecommendation";

jest.mock("./resultSync", () => ({ queueGameResult: jest.fn(), reportResultStorageFailure: jest.fn(), reportResultStorageRecovered: jest.fn() }));
jest.mock("./economyManager", () => ({ awardTrainingCoins: jest.fn(() => ({ awarded: false })) }));
jest.mock("../analytics/recommendation/onlineRecommendation", () => ({ completeActiveRecommendation: jest.fn().mockResolvedValue(null) }));

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  jest.clearAllMocks();
  awardTrainingCoins.mockReturnValue({ awarded: false });
  completeActiveRecommendation.mockResolvedValue(null);
});

const save = (rawResult, mode = "training", childId = "child-1") => saveUnifiedResult({
  rawResult, mode, gameId: "DCCS", child: { childId },
});

test("failed durable queue cannot award coins or advance a stage", () => {
  queueGameResult.mockImplementationOnce(() => { throw new DOMException("Full", "QuotaExceededError"); });
  const warning = jest.spyOn(console, "warn").mockImplementation(() => {});
  expect(() => save({ stageId: "must-stay-incomplete", completed: true, stars: 3 })).toThrow("Full");
  expect(awardTrainingCoins).not.toHaveBeenCalled();
  expect(completeActiveRecommendation).not.toHaveBeenCalled();
  expect(Object.keys(localStorage).some((key) => key.startsWith("ef_training_progress_v1:"))).toBe(false);
  warning.mockRestore();
});

test("LB keeps its official finalScore and averageReactionTime in the saved summary", () => {
  const raw = { finalScore: 98, averageReactionTime: 290, accuracy: 100,
    trials: [{ stageId: "forward", stepIndex: 0, isCorrect: true }] };
  const saved = saveUnifiedResult({ rawResult: raw, gameId: "LB", mode: "test", child: { childId: "child-1" } });
  expect(saved.summary).toMatchObject({ score: 98, avgReactionTime: 290, accuracy: 100 });
  expect(queueGameResult).toHaveBeenCalledWith(expect.objectContaining({ summary: expect.objectContaining({ score: 98 }) }));
  expect(saved.rawResult.finalScore).toBe(98);
  expect(saved.trials).toEqual(raw.trials);
});

test("explicit CBT accuracyPercent supplies percent without guessing legacy ratio units", () => {
  const raw = { accuracy: 0.75, accuracyPercent: 75, score: 67,
    trials: [{ sequence: [1, 2], answer: [1, 2], isCorrect: true }] };
  const saved = normalizeGameResult({ rawResult: raw, gameId: "CBT" });
  expect(saved.summary.accuracy).toBe(75);
  expect(saved.rawResult).toEqual(raw);
  expect(normalizeGameResult({ rawResult: { accuracy: 0.75 }, gameId: "CBT" }).summary.accuracy).toBe(0.75);
});

test("SRT variability, actual hints and interval protocol reach the unified clinical payload", () => {
  const rawResult = { rtStd: 0, rtCV: 0, promptCount: 2,
    protocol: { stimulusIntervalsMs: [1000, 3000] },
    longAttentionMetrics: { rtStdIncrease: 20 }, metrics: { goldenPurpose: "game_reward" },
  };
  expect(normalizeGameResult({ rawResult, gameId: "SRT" }).metrics).toMatchObject({
    rtStd: 0, rtCV: 0, promptCount: 2, longAttentionMetrics: { rtStdIncrease: 20 },
    protocol: { stimulusIntervalsMs: [1000, 3000] }, goldenPurpose: "game_reward",
  });
});

test("CBT reminder and playback-click events reach the clinical payload independently", () => {
  const rawResult = { promptCount: 2, earlyClickCount: 1,
    promptEvents: [{ type: "idle_mouse" }, { type: "wrong_answer_hint" }],
    earlyClickEvents: [{ type: "early_click", interpretation: "timing_event_requires_context" }],
    protocol: { answerLimitMs: 15000 },
  };
  expect(normalizeGameResult({ rawResult, gameId: "CBT" }).metrics).toMatchObject(rawResult);
});

test("PM actual prompts, confusion associations and click history reach the unified payload", () => {
  const trials = [{ protocolVersion: "2.0.0", promptCount: 1, selectedIds: ["PM22"], targetIds: ["PM10"],
    tapLogs: [{ action: "select", itemId: "PM22", timestamp: 4000 }],
    confusionAnalysis: { possibleConfusionCount: 1, errors: [{ selectedId: "PM22", matchedTargetIds: ["PM10"], type: "visual_similarity" }] } }];
  const rawResult = { protocolVersion: "2.0.0", trials,
    scoring: { summary: { promptCount: 1, possibleConfusionCount: 1, visualConfusionCount: 1, categoryConfusionCount: 0 } },
    stimulusPolicy: { showTime: 5, answerTimeLimit: 15 } };
  const result = normalizeGameResult({ rawResult, gameId: "PM" });
  expect(result.metrics).toMatchObject({ protocolVersion: "2.0.0", promptCount: 1, possibleConfusionCount: 1, visualConfusionCount: 1, categoryConfusionCount: 0 });
  expect(result.trials[0]).toMatchObject(trials[0]);
  expect(result.rawResult).toEqual(rawResult);
});

test("retrying a completed attempt reuses result and behavioral IDs for cloud upsert", () => {
  const raw = { finishedAt: "2026-09-12T01:32:01.123Z", score: 100, trials: [{ correct: true }] };
  const first = save(raw);
  const retry = save(JSON.parse(JSON.stringify(raw)));
  expect(retry.resultId).toBe(first.resultId);
  expect(retry.behavioral).toEqual(first.behavioral);
  expect(JSON.parse(localStorage.getItem(ALL_RESULTS_KEY))).toHaveLength(1);
  expect(queueGameResult.mock.calls.map(([result]) => result.resultId)).toEqual([first.resultId, first.resultId]);
  expect(JSON.parse(localStorage.getItem("dccsTrainingResult")).resultId).toBe(first.resultId);
});

test("new attempts, children and modes each keep their own result", () => {
  const raw = { finishedAt: "2026-09-12T01:32:01.123Z", score: 100, trials: [{ correct: true }] };
  const results = [save(raw), save({ ...raw, finishedAt: "2026-09-12T01:32:01.456Z" }), save(raw, "test"), save(raw, "training", "child-2")];
  expect(new Set(results.map((result) => result.resultId)).size).toBe(4);
  expect(JSON.parse(localStorage.getItem(ALL_RESULTS_KEY))).toHaveLength(4);
});

test("same raw object without timestamps can be retried without duplicating", () => {
  const raw = { score: 0 };
  expect(save(raw).resultId).toBe(save(raw).resultId);
  expect(JSON.parse(localStorage.getItem(ALL_RESULTS_KEY))).toHaveLength(1);
});

test("retrying a failed display cache restores history without repeating rewards or queuing", () => {
  const write = Storage.prototype.setItem;
  const fault = jest.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, value) {
    if (key.startsWith("result:")) throw new DOMException("Full", "QuotaExceededError");
    return write.call(this, key, value);
  });
  const warning = jest.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const saved = save({ finishedAt: "2026-11-01T00:00:00Z", score: 80 });
    const [, { retry }] = reportResultStorageFailure.mock.calls[0];
    fault.mockRestore();
    const newer = save({ finishedAt: "2026-11-02T00:00:00Z", score: 90 });
    retry({ syncStatus: "synced", syncState: { researchHierarchy: "verified" } });
    const history = JSON.parse(localStorage.getItem(ALL_RESULTS_KEY));
    expect(history.map((item) => item.resultId)).toEqual(expect.arrayContaining([saved.resultId, newer.resultId]));
    expect(history.find((item) => item.resultId === saved.resultId).syncStatus).toBe("synced");
    expect(JSON.parse(localStorage.getItem("result:DCCS:training")).resultId).toBe(newer.resultId);
    expect(queueGameResult).toHaveBeenCalledTimes(2);
    expect(awardTrainingCoins).toHaveBeenCalledTimes(2);
  } finally { fault.mockRestore(); warning.mockRestore(); }
});

test("display quota failure reports storage risk after durable queuing instead of hiding it", () => {
  const setItem = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new DOMException("Full", "QuotaExceededError"); });
  const warning = jest.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const saved = saveUnifiedResult({ rawResult: { finalScore: 98, trials: [{ isCorrect: true }] }, gameId: "LB", mode: "test" });
    expect(queueGameResult).toHaveBeenCalledWith(expect.objectContaining({ resultId: saved.resultId, trials: [{ isCorrect: true }] }));
    expect(reportResultStorageFailure).toHaveBeenCalledTimes(1);
    expect(saved.syncStatus).toBe("pending");
  } finally { setItem.mockRestore(); warning.mockRestore(); }
});
