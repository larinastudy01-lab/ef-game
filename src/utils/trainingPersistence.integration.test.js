// Exercise the real result manager, outbox, progress projection, achievements
// and economy together. Only the remote database/auth/recommendation boundary
// is replaced; these tests do not assert real Supabase persistence or RLS.
import { getAllUnifiedResults, saveUnifiedResult } from "./resultManager";
import { flushResultOutbox, getResultSyncState, readResultOutbox, RESULT_OUTBOX_PREFIX,
  retryResultStorage, startResultSync } from "./resultSync";
import { readTrainingStageProgress } from "./trainingStageProgress";
import { calculateCoinReward, getEconomy } from "./economyManager";
import { getPatientById, saveGameResultToCloud } from "../lib/database";
import { supabase } from "../lib/supabaseClient";
import { completeActiveRecommendation, readActiveRecommendation } from "../analytics/recommendation/onlineRecommendation";

jest.mock("../lib/database", () => ({ getPatientById: jest.fn(), saveGameResultToCloud: jest.fn() }));
jest.mock("../lib/supabaseClient", () => ({ supabase: { auth: { onAuthStateChange: jest.fn() } } }));
jest.mock("../analytics/recommendation/onlineRecommendation", () => ({
  completeActiveRecommendation: jest.fn(), readActiveRecommendation: jest.fn(),
}));

const games = ["SRT", "PM", "CBT", "DCCS", "ARI", "LB"];
const child = { childId: "synthetic-training-child" };
const stageId = "synthetic-map-session:stage-1";
const acknowledged = (result) => ({ id: result.resultId, syncState: {
  gameResult: "saved", researchHierarchy: "verified",
  expectedTrialCount: result.trials.length, verifiedTrialCount: result.trials.length,
} });
const online = (value) => Object.defineProperty(navigator, "onLine", { configurable: true, value });
const makeRaw = (overrides = {}) => ({
  completed: true, status: "completed", trainingStageId: stageId, trainingLevel: 2,
  finishedAt: "2026-12-02T01:00:00.000Z", stars: 3, accuracy: 100, totalTrials: 4,
  trials: Array.from({ length: 4 }, (_, index) => ({ trialIndex: index, isCorrect: true, reactionTime: 500 })),
  ...overrides,
});
const save = (gameId, rawResult = makeRaw(), selectedChild = child) =>
  saveUnifiedResult({ rawResult, gameId, mode: "training", difficulty: "easy", child: selectedChild });
const progress = (selectedChild = child) => readTrainingStageProgress(selectedChild.childId, stageId);
let stop, authChanged;

beforeEach(async () => {
  jest.useFakeTimers();
  localStorage.clear(); sessionStorage.clear(); jest.clearAllMocks();
  online(false);
  Object.defineProperty(navigator, "locks", { configurable: true, value: undefined });
  localStorage.setItem("currentChild", JSON.stringify(child));
  getPatientById.mockResolvedValue(null);
  saveGameResultToCloud.mockImplementation(async (result) => acknowledged(result));
  readActiveRecommendation.mockReturnValue(null);
  completeActiveRecommendation.mockResolvedValue(null);
  supabase.auth.onAuthStateChange.mockImplementation((callback) => {
    authChanged = callback;
    callback("INITIAL_SESSION", { user: { id: "synthetic-owner-a" } });
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  });
  stop = startResultSync();
  await flushResultOutbox();
  jest.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(async () => {
  jest.restoreAllMocks();
  // Drain retries while offline, then stop listeners before clearing fixtures.
  online(false); await retryResultStorage(); await flushResultOutbox(); stop();
  jest.clearAllTimers(); jest.useRealTimers();
});

describe.each(games)("%s real training persistence pipeline", (gameId) => {
  test("offline completion survives sync restart and uploads the same trials and IDs", async () => {
    const raw = makeRaw();
    const result = save(gameId, raw);
    const entry = readResultOutbox()[0];
    expect(entry.ownerId).toBe("synthetic-owner-a");
    expect(entry.result.trials).toEqual(raw.trials);
    expect(progress()).toMatchObject({ completed: true, gameId, stars: 3, resultId: result.resultId });
    const balance = getEconomy(child.childId).coins;
    stop(); stop = startResultSync();
    expect(readResultOutbox()[0].result.behavioral).toEqual(result.behavioral);
    online(true); await flushResultOutbox();
    expect(saveGameResultToCloud).toHaveBeenCalledWith(expect.objectContaining({
      resultId: result.resultId, behavioral: result.behavioral, trials: raw.trials,
    }), { expectedOwnerId: "synthetic-owner-a" });
    expect(readResultOutbox()).toHaveLength(0);
    expect(getAllUnifiedResults()[0].syncStatus).toBe("synced");
    expect(getEconomy(child.childId).coins).toBe(balance);
    expect(progress().resultId).toBe(result.resultId);
  });

  test("failed and partially acknowledged uploads retain the source until verified retry", async () => {
    const result = save(gameId);
    const key = `${RESULT_OUTBOX_PREFIX}${result.resultId}`;
    const source = localStorage.getItem(key);
    online(true);
    saveGameResultToCloud.mockRejectedValueOnce(new Error("Synthetic network interruption"));
    await flushResultOutbox();
    expect(JSON.parse(localStorage.getItem(key)).result).toEqual(JSON.parse(source).result);
    saveGameResultToCloud.mockResolvedValueOnce({ ...acknowledged(result), syncState: {
      ...acknowledged(result).syncState, verifiedTrialCount: 3,
    } });
    await flushResultOutbox();
    expect(JSON.parse(localStorage.getItem(key)).result).toEqual(JSON.parse(source).result);
    await flushResultOutbox();
    expect(readResultOutbox()).toHaveLength(0);
    expect(saveGameResultToCloud.mock.calls.every(([record]) => record.resultId === result.resultId)).toBe(true);
  });

  test("duplicate save awards once; a zero-star replay replaces only its own stage", () => {
    const raw = makeRaw();
    const first = save(gameId, raw);
    const balance = getEconomy(child.childId).coins;
    const duplicate = save(gameId, JSON.parse(JSON.stringify(raw)));
    expect(duplicate.resultId).toBe(first.resultId);
    expect(readResultOutbox()).toHaveLength(1);
    expect(getEconomy(child.childId).coins).toBe(balance);
    const replay = save(gameId, makeRaw({ finishedAt: "2026-12-02T02:00:00.000Z", stars: 0, accuracy: 0,
      trials: raw.trials.map((trial) => ({ ...trial, isCorrect: false })) }));
    expect(replay.resultId).not.toBe(first.resultId);
    expect(readResultOutbox()).toHaveLength(2);
    expect(progress()).toMatchObject({ resultId: replay.resultId, stars: 0, gameId });
    expect(readTrainingStageProgress(child.childId, "synthetic-map-session:stage-2")).toBeNull();
    expect(readTrainingStageProgress("another-child", stageId)).toBeNull();
    expect(getAllUnifiedResults()).toHaveLength(2);
  });

  test("interrupted attempt preserves trials without advancing progress or awarding coins", async () => {
    const raw = makeRaw({ completed: false, status: "interrupted", stars: 0, trials: [{ isCorrect: false, trialIndex: 0 }] });
    const result = save(gameId, raw);
    expect(readResultOutbox()[0].result).toMatchObject({ resultId: result.resultId, trials: raw.trials,
      session: { status: "interrupted" } });
    expect(progress()).toBeNull(); expect(getEconomy(child.childId).coins).toBe(0);
    online(true); await flushResultOutbox();
    expect(saveGameResultToCloud.mock.calls[0][0].session.status).toBe("interrupted");
    expect(readResultOutbox()).toHaveLength(0); expect(progress()).toBeNull();
  });

  test("quota failure retries the complete save with stable IDs, progress, mirrors and one reward", async () => {
    const raw = makeRaw();
    const write = Storage.prototype.setItem;
    const fault = jest.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, value) {
      if (key.startsWith(RESULT_OUTBOX_PREFIX)) throw new DOMException("Synthetic quota", "QuotaExceededError");
      return write.call(this, key, value);
    });
    expect(() => save(gameId, raw)).toThrow("Synthetic quota");
    expect(readResultOutbox()).toHaveLength(0); expect(progress()).toBeNull();
    expect(getEconomy(child.childId).coins).toBe(0);
    await retryResultStorage();
    expect(getResultSyncState().storageError).toBe(true);
    fault.mockRestore(); await retryResultStorage();
    expect(readResultOutbox()).toHaveLength(1);
    const recovered = readResultOutbox()[0].result;
    expect(recovered.trials).toEqual(raw.trials);
    expect(progress()).toMatchObject({ resultId: recovered.resultId, stars: 3 });
    expect(getAllUnifiedResults().map((row) => row.resultId)).toEqual([recovered.resultId]);
    expect(getEconomy(child.childId).coins).toBe(calculateCoinReward({ stars: 3, difficulty: "easy" }));
    const balance = getEconomy(child.childId).coins;
    expect(save(gameId, raw).resultId).toBe(recovered.resultId);
    expect(getEconomy(child.childId).coins).toBe(balance);
    expect(getResultSyncState().storageError).toBe(false);
  });

  test("display-cache failure retries after upload without re-awarding or replacing a newer attempt", async () => {
    const write = Storage.prototype.setItem;
    const fault = jest.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, value) {
      if (key.startsWith("result:")) throw new DOMException("Synthetic cache quota", "QuotaExceededError");
      return write.call(this, key, value);
    });
    const first = save(gameId);
    expect(readResultOutbox()).toHaveLength(1); expect(getResultSyncState().storageError).toBe(true);
    const balance = getEconomy(child.childId).coins;
    fault.mockRestore();
    const newer = save(gameId, makeRaw({ finishedAt: "2026-12-02T02:00:00.000Z", stars: 1, accuracy: 50 }));
    online(true); await flushResultOutbox(); await retryResultStorage();
    expect(readResultOutbox()).toHaveLength(0);
    expect(getAllUnifiedResults().map((row) => row.resultId)).toEqual([newer.resultId, first.resultId]);
    expect(getAllUnifiedResults().every((row) => row.syncStatus === "synced")).toBe(true);
    expect(progress()).toMatchObject({ resultId: newer.resultId, stars: 1 });
    expect(getEconomy(child.childId).coins).toBe(balance + calculateCoinReward({ stars: 1, difficulty: "easy" }));
    expect(getResultSyncState().storageError).toBe(false);
  });

  test("account switch cannot upload or expose the original child's result under another guardian", async () => {
    const result = save(gameId);
    authChanged("SIGNED_IN", { user: { id: "synthetic-owner-b" } });
    online(true); await flushResultOutbox();
    expect(saveGameResultToCloud).not.toHaveBeenCalled();
    expect(getAllUnifiedResults()).toHaveLength(0);
    expect(readResultOutbox()[0].ownerId).toBe("synthetic-owner-a");
    authChanged("SIGNED_IN", { user: { id: "synthetic-owner-a" } });
    await flushResultOutbox();
    expect(readResultOutbox()).toHaveLength(0);
    expect(getAllUnifiedResults()[0].resultId).toBe(result.resultId);
  });

  test("quota during the reward write resumes the completion effects after the result is durable", async () => {
    const write = Storage.prototype.setItem;
    const fault = jest.spyOn(Storage.prototype, "setItem").mockImplementation(function (key, value) {
      if (key === `ef_economy_${child.childId}`) throw new DOMException("Synthetic reward quota", "QuotaExceededError");
      return write.call(this, key, value);
    });
    const result = save(gameId);
    expect(readResultOutbox()[0].result.resultId).toBe(result.resultId);
    expect(getResultSyncState().storageError).toBe(true);
    expect(getEconomy(child.childId).coins).toBe(0);
    // The cloud may verify the acquisition before local completion effects
    // recover. Its acknowledgement must also reach the resumed display cache.
    online(true); await flushResultOutbox();
    expect(readResultOutbox()).toHaveLength(0);
    fault.mockRestore(); await retryResultStorage();
    expect(progress()?.resultId).toBe(result.resultId);
    expect(getAllUnifiedResults()[0].resultId).toBe(result.resultId);
    expect(getAllUnifiedResults()[0].syncStatus).toBe("synced");
    expect(getEconomy(child.childId).coins).toBe(calculateCoinReward({ stars: 3, difficulty: "easy" }));
    await retryResultStorage();
    expect(getEconomy(child.childId).rewardedResults).toEqual([result.resultId]);
    expect(getResultSyncState().storageError).toBe(false);
  });

  test("a failed recommendation outcome retains the verified acquisition until outcome retry succeeds", async () => {
    const decision = { recommendationId: "synthetic-decision", trainingStageId: stageId };
    readActiveRecommendation.mockReturnValue(decision);
    completeActiveRecommendation.mockRejectedValue(new Error("Synthetic outcome unavailable"));
    const result = save(gameId);
    const key = `${RESULT_OUTBOX_PREFIX}${result.resultId}`;
    const source = localStorage.getItem(key);
    expect(readResultOutbox()[0].recommendation).toEqual(decision);
    online(true); await flushResultOutbox();
    expect(JSON.parse(localStorage.getItem(key)).result).toEqual(JSON.parse(source).result);
    completeActiveRecommendation.mockResolvedValue(null);
    await flushResultOutbox();
    expect(completeActiveRecommendation).toHaveBeenLastCalledWith(expect.objectContaining({ resultId: result.resultId }), decision);
    expect(readResultOutbox()).toHaveLength(0);
    expect(getEconomy(child.childId).rewardedResults).toEqual([result.resultId]);
  });
});
