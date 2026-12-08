import { act, StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createTestAttempt, useTestAttempt } from "./useTestAttempt";
import { readResultOutbox } from "./resultSync";
import { buildBehavioralHierarchy } from "../analytics/trials/buildBehavioralHierarchy";
import { useAttemptLifecycle } from "./useAttemptLifecycle";
import * as storageRuntime from "./resultStorageRuntime";

jest.mock("../lib/database", () => ({ saveGameResultToCloud: jest.fn().mockResolvedValue(null) }));
jest.mock("../lib/supabaseClient", () => ({ supabase: { auth: { onAuthStateChange: jest.fn() } } }));
jest.mock("./economyManager", () => ({ awardTrainingCoins: jest.fn() }));
jest.mock("../analytics/recommendation/onlineRecommendation", () => ({ completeActiveRecommendation: jest.fn() }));

const child = { childId: "child-1", guardian_id: "owner-a" };
function renderRecorder(gameId) {
  const container = document.createElement("div");
  const root = createRoot(container);
  const result = { current: null };
  function Harness() {
    result.current = useTestAttempt({ gameId });
    return null;
  }
  act(() => { root.render(<Harness />); });
  return { result, unmount: () => act(() => root.unmount()) };
}
beforeEach(() => {
  jest.useFakeTimers();
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem("currentChild", JSON.stringify(child));
  Object.defineProperty(navigator, "onLine", { configurable: true, value: false });
});
afterEach(() => { jest.clearAllTimers(); jest.useRealTimers(); });

test("begin and every answer persist an incomplete attempt with stable behavioral IDs", () => {
  const attempt = createTestAttempt({ gameId: "CBT", route: "/test-cbt" });
  const first = attempt.begin(child);
  expect(readResultOutbox()[0].result.session.finishedAt).toBeNull();
  attempt.checkpoint({ trials: [{ correct: false, reactionTime: 1234 }] });
  const firstTrialId = readResultOutbox()[0].result.behavioral.trialIds[0];
  attempt.checkpoint({ trials: [{ correct: false, reactionTime: 1234 }, { correct: true }] });
  const [entry] = readResultOutbox();
  expect(entry.result.resultId).toBe(first.resultId);
  expect(entry.result.behavioral.trialIds[0]).toBe(firstTrialId);
  expect(entry.result.trials).toHaveLength(2);
  expect(localStorage.getItem("cbtTestResult")).toBeNull();
  attempt.interrupt();
});

test("failed performance can finish; completion retains the attempt and original account", () => {
  const attempt = createTestAttempt({ gameId: "ARI" });
  const first = attempt.begin(child);
  attempt.checkpoint({ trials: [{ isCorrect: false }] });
  const partial = readResultOutbox()[0].result;
  const final = attempt.complete({ score: 0, stars: 0, trials: [{ isCorrect: false }] });
  const [entry] = readResultOutbox();
  expect(final.resultId).toBe(first.resultId);
  expect(entry.result.behavioral).toEqual(partial.behavioral);
  expect(entry.result.session.status).toBe("completed");
  expect(entry.activeTabId).toBeNull();
  expect(entry.ownerId).toBe("owner-a");
  attempt.interrupt();
  expect(readResultOutbox()[0].result.session.status).toBe("completed");
});

test("unmount and closing the page preserve incomplete answers without legacy completion keys", async () => {
  const { result, unmount } = renderRecorder("PM");
  act(() => {
    result.current.begin();
    result.current.checkpoint({ trials: [{ isCorrect: true, reactionTime: 1500 }] });
  });
  await act(async () => { unmount(); });
  const [entry] = readResultOutbox();
  expect(entry.result.session.status).toBe("interrupted");
  expect(entry.result.trials).toHaveLength(1);
  expect(localStorage.getItem("pmTestResult")).toBeNull();
  const hierarchy = buildBehavioralHierarchy(entry.result);
  expect(hierarchy.session.sessionStatus).toBe("interrupted");
  expect(hierarchy.taskSession.completionStatus).toBe("interrupted");
});

test("pagehide marks interruption; starting again creates a separate attempt", () => {
  const { result, unmount } = renderRecorder("DCCS");
  act(() => { result.current.begin(); });
  const firstId = readResultOutbox()[0].result.resultId;
  act(() => { window.dispatchEvent(new Event("pagehide")); result.current.begin(); });
  expect(readResultOutbox()).toHaveLength(2);
  expect(readResultOutbox().find((entry) => entry.result.resultId === firstId).result.session.status).toBe("interrupted");
  unmount();
});

test("repeated completion returns the same acquisition without a second result or trial identity", () => {
  const recorder = createTestAttempt({ gameId: "PM" });
  const started = recorder.begin(child);
  const raw = { trials: [{ isCorrect: true, reactionTime: 500 }] };
  const first = recorder.complete(raw);
  const firstEntry = readResultOutbox()[0];
  const second = recorder.complete({ ...raw });
  expect(second).toEqual(first);
  expect(second.resultId).toBe(started.resultId);
  expect(readResultOutbox()).toHaveLength(1);
  expect(readResultOutbox()[0].revision).toBe(firstEntry.revision);
  expect(readResultOutbox()[0].result.behavioral).toEqual(firstEntry.result.behavioral);
});

test("effect replay preserves the active acquisition, while actual unmount interrupts it", async () => {
  const container = document.createElement("div"), root = createRoot(container);
  let recorder;
  function Harness() {
    recorder = useTestAttempt({ gameId: "PM" });
    const begun = useRef(false);
    useEffect(() => { if (!begun.current) { begun.current = true; recorder.begin(child); } }, [recorder]);
    return null;
  }
  await act(async () => root.render(<StrictMode><Harness /></StrictMode>));
  act(() => recorder.checkpoint({ trials: [{ isCorrect: true }] }));
  expect(readResultOutbox()).toHaveLength(1);
  expect(readResultOutbox()[0].result.session.status).toBe("in_progress");
  expect(readResultOutbox()[0].result.trials).toHaveLength(1);
  await act(async () => root.unmount());
  expect(readResultOutbox()[0].result.session.status).toBe("interrupted");
});

test("a real storage stop cannot silently complete or append answers to the stopped acquisition", () => {
  const recorder = createTestAttempt({ gameId: "CBT" });
  const first = recorder.begin(child);
  recorder.checkpoint({ trials: [{ isCorrect: true }] });
  recorder.suspend("storage_failed");
  recorder.checkpoint({ trials: [{ isCorrect: true }, { isCorrect: false }] });
  const stopped = recorder.complete({ status: "completed", trials: [] });
  expect(stopped.resultId).toBe(first.resultId);
  expect(stopped.status).toBe("interrupted");
  expect(stopped.trials).toHaveLength(1);
  expect(readResultOutbox()).toHaveLength(1);
  expect(readResultOutbox()[0].result.trials).toHaveLength(1);
});

test("completed acquisition is insulated from later mutations of the game answer buffer", () => {
  const recorder = createTestAttempt({ gameId: "PM" });
  recorder.begin(child);
  const trials = [{ isCorrect: true, reactionTime: 500 }];
  recorder.checkpoint({ trials });
  const completed = recorder.complete({ trials });
  trials.push({ isCorrect: false });
  trials[0].reactionTime = 9999;
  expect(completed.trials).toEqual([{ isCorrect: true, reactionTime: 500 }]);
  completed.trials[0].reactionTime = 123;
  expect(recorder.complete({ trials }).trials[0].reactionTime).toBe(500);
  expect(recorder.complete({ trials }).resultId).toBe(completed.resultId);
  expect(readResultOutbox()[0].result.trials).toHaveLength(1);
});

test("freezing keeps legacy raw values before the existing storage sanitizer", () => {
  const recorder = createTestAttempt({ gameId: "PM" });
  recorder.begin(child);
  const trial = { reactionTime: Infinity, optional: undefined, isCorrect: false };
  const completed = recorder.complete({ trials: [trial] });
  expect(completed.trials[0].reactionTime).toBe(Infinity);
  expect(Object.prototype.hasOwnProperty.call(completed.trials[0], "optional")).toBe(true);
  expect(readResultOutbox()[0].result.trials[0].reactionTime).toBe(0);
});

test("late completion after genuine unmount cannot create a second completed result", () => {
  const recorder = createTestAttempt({ gameId: "PM" });
  const begun = recorder.begin(child);
  recorder.checkpoint({ trials: [{ isCorrect: true }] });
  recorder.interrupt("left_test");
  const late = recorder.complete({ status: "completed", trials: [{ isCorrect: true }] });
  expect(late.resultId).toBe(begun.resultId);
  expect(late.status).toBe("interrupted");
  expect(readResultOutbox()).toHaveLength(1);
});

test("storage failure still suspends if the boundary unmounts before its event listener runs", async () => {
  const enabled = jest.spyOn(storageRuntime, "isDurableResultStorageEnabled").mockReturnValue(true);
  const state = jest.spyOn(storageRuntime, "getDurableStorageState").mockReturnValue({ error: { code: "IndexedDBQuotaExceeded" } });
  const recorder = { interrupt: jest.fn(), suspend: jest.fn(), heartbeat: jest.fn() };
  const root = createRoot(document.createElement("div"));
  function Harness() { useAttemptLifecycle(recorder); return null; }
  try {
    await act(async () => root.render(<Harness />));
    await act(async () => root.unmount());
    expect(recorder.suspend).toHaveBeenCalledWith("storage_failed");
    expect(recorder.interrupt).not.toHaveBeenCalled();
  } finally { enabled.mockRestore(); state.mockRestore(); }
});
