import "../testSupport/srtPresentationFixture";
import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TrainingPageSRT from "./TrainingPage_SRT";
import TestPageSRT from "./TestPage_SRT";
import { saveUnifiedResult } from "../utils/resultManager";
import { useTestAttempt } from "../utils/useTestAttempt";
import { SRT_TRAINING_SETTINGS } from "../utils/srtProtocol";

jest.mock("../utils/resultManager", () => ({ saveUnifiedResult: jest.fn() }));
jest.mock("../utils/useTestAttempt", () => ({ useTestAttempt: jest.fn() }));
// These regression tests isolate the existing assessment/training timers.
// The real audio gate is covered in srtPractice and srtAssessmentAudio tests.
jest.mock("../config/srtAudioConfig", () => ({
  ...jest.requireActual("../config/srtAudioConfig"),
  SRT_ASSESSMENT_INTRO_CUES: [],
}));
jest.mock("../components/SrtTestTutorial", () => ({
  __esModule: true,
  default: ({ onReady }) => <section aria-label="SRT 試玩"><button onClick={onReady}>通過試玩</button></section>,
}));

const advance = (milliseconds) => act(() => jest.advanceTimersByTime(milliseconds));
const acorn = () => screen.queryByTestId("srt-stimulus");

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  window.HTMLMediaElement.prototype.play.mockResolvedValue(undefined);
  localStorage.clear();
  localStorage.setItem("currentChild", JSON.stringify({ childId: "child-srt", name: "測試" }));
  useTestAttempt.mockReturnValue({ begin: jest.fn(), checkpoint: jest.fn(), complete: (result) => result });
  jest.spyOn(Math, "random").mockReturnValue(0.99);
});

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function startTraining(difficulty) {
  render(<MemoryRouter initialEntries={[`/training-srt?difficulty=${difficulty}`]}><TrainingPageSRT /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "進入遊戲" }));
  fireEvent.click(screen.getByRole("button", { name: "跳過動畫" }));
  fireEvent.click(screen.getByRole("button", { name: "跳過動畫" }));
}

function startTest() {
  render(<MemoryRouter><TestPageSRT /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "進入遊戲" }));
  fireEvent.click(screen.getByRole("button", { name: "跳過動畫" }));
  fireEvent.click(screen.getByRole("button", { name: "通過試玩" }));
}

test.each(["01", "02"].flatMap((version) => ["ended", "跳過動畫", "下一步"].map((action) => [version, action])))("assessment %s uses SRT_step and waits for practice after %s", (version, action) => {
  if (version === "02") localStorage.setItem("srtTestLastVersion_child-srt", "01");
  render(<MemoryRouter><TestPageSRT /></MemoryRouter>);
  localStorage.setItem("srtTestResult_child-srt", JSON.stringify({ score: 42 }));
  expect(screen.getByAltText("SRT 遊戲圖示")).toHaveAttribute("src", "SRT_icon.webp");
  fireEvent.click(screen.getByRole("button", { name: "進入遊戲" }));
  expect(screen.getByRole("region", { name: "步驟教學影片" })).toBeInTheDocument();
  const video = screen.getByLabelText("SRT 步驟教學影片");
  expect(video).toHaveAttribute("src", "SRT_step.mp4");
  expect(video).toHaveAttribute("autoplay");
  expect(screen.queryByRole("img", { name: /用手指點擊/ })).not.toBeInTheDocument();
  video.pause = jest.fn();
  if (action === "ended") fireEvent.ended(video);
  else fireEvent.click(screen.getByRole("button", { name: action }));
  expect(video.pause).toHaveBeenCalledTimes(1);

  expect(screen.getByRole("region", { name: "SRT 試玩" })).toBeInTheDocument();
  expect(screen.queryByTestId("srt-game-area")).not.toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("srtTestResult_child-srt"))).toEqual({ score: 42 });
  expect(useTestAttempt().begin).not.toHaveBeenCalled();
  expect(useTestAttempt().checkpoint).not.toHaveBeenCalled();
  expect(saveUnifiedResult).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "通過試玩" }));
  expect(useTestAttempt().begin).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("srt-game-area")).toBeInTheDocument();
});

test.each([0, 0.25, 0.99])("assessment presents only the two requested stimuli at 3:1, with 1200ms windows (random %s)", (random) => {
  Math.random.mockReturnValue(random);
  startTest();
  const interval = random < 0.5 ? 2000 : 3000;
  const stimulusTypes = [];
  for (let index = 0; index < 12; index += 1) {
    for (let wait = 0; !acorn() && wait < 400; wait++) advance(10);
    advance(20); // Commit and onset frame.
    const stimulus = acorn();
    expect(stimulus).toBeInTheDocument();
    stimulusTypes.push(stimulus.getAttribute("alt"));
    expect(stimulus.getAttribute("src")).toBe(stimulus.getAttribute("alt") === "壞葡萄" ? "Grape_bad.webp" : "Grape_good.webp");
    // Never advance the next onset just because the response window expires.
    advance(1200);
    expect(acorn()).toBeNull();
  }
  expect(stimulusTypes.filter((type) => type === "好葡萄")).toHaveLength(9);
  expect(stimulusTypes.filter((type) => type === "壞葡萄")).toHaveLength(3);
  for (let index = 0; index < stimulusTypes.length; index += 4) {
    expect(stimulusTypes.slice(index, index + 4).filter((type) => type === "壞葡萄")).toHaveLength(1);
  }
  const records = useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials;
  expect(records).toHaveLength(12);
  expect(records.every((record) => record.visibleTimeMs === 1200 && record.trialValidity === "valid")).toBe(true);
  expect(records.slice(1).every(record => record.stimulusIntervalMs >= interval && record.stimulusIntervalMs <= interval + 16)).toBe(true);
  expect(records.filter((record) => record.targetType === "normal").every((record) => record.action === "miss")).toBe(true);
  expect(records.filter((record) => record.targetType === "rotten").every((record) => record.action === "correctAvoid")).toBe(true);
});

test.each([0, 0.99])("assessment random %s keeps 1200ms stimuli and finishes at exactly eight minutes", (random) => {
  Math.random.mockReturnValue(random);
  startTest();
  const startedAt = performance.now();
  advance((random < 0.5 ? 2000 : 3000) + 20);
  const onset = useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[0].stimulusOnsetMs;
  expect(onset).not.toBeNull();
  advance(1199 - (performance.now() - onset));
  expect(acorn()).toBeInTheDocument();
  advance(1);
  expect(acorn()).toBeNull();
  expect(useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[0]).toMatchObject({
    visibleTimeMs: 1200, action: "miss", targetType: "normal", timeout: true,
  });
  advance(480000 - (performance.now() - startedAt) - 1);
  expect(saveUnifiedResult).not.toHaveBeenCalled();
  expect(screen.getByTestId("srt-game-area")).toBeInTheDocument();
  advance(1);
  expect(saveUnifiedResult.mock.calls[0][0].rawResult).toMatchObject({
    durationMs: 480000,
    plannedDurationMs: 480000,
    maxTrials: 241,
    completionReason: "time_up",
    protocol: {
      version: "3.0.0-pilot.1", testVersion: "01", stimulusSetId: "test01", stimulusName: "葡萄",
      visibleTimeMs: 1200, responseWindowMs: 1200, stimulusIntervalsMs: [2000, 3000],
      normalRate: 0.75, rottenRate: 0.25, targetToNonTargetRatio: [3, 1],
    },
  });
});

test("entry level waits for the click, prompts once after 3s and saves even an unclicked prompt", () => {
  startTraining("beginner");
  advance(1020);
  const original = acorn();
  expect(original).toHaveStyle({ width: "118px" });
  advance(2980);
  expect(screen.queryByAltText("點擊橡實提示")).not.toBeInTheDocument();
  advance(20);
  expect(screen.getByAltText("點擊橡實提示")).toBeInTheDocument();
  advance(10000);
  expect(acorn()).toBe(original);
  advance(180000 - 14020);
  const result = saveUnifiedResult.mock.calls[0][0].rawResult;
  expect(result.trials).toHaveLength(0);
  expect(result.promptCount).toBe(1);
  expect(result.metrics.promptCount).toBe(1);
  expect(result.pendingTrial).toMatchObject({ promptCount: 1, assisted: true });
});

test("entry level clears its prompt on click and records assistance without timing out", () => {
  startTraining("easy-1"); // An existing link uses the new entry level.
  advance(4020);
  fireEvent.click(screen.getByRole("button", { name: "普通橡實" }));
  expect(document.querySelector(".srt-target-feedback")).toBeInTheDocument();
  expect(screen.queryByAltText("點擊橡實提示")).not.toBeInTheDocument();
  expect(acorn()).toBeNull();
  advance(1020);
  expect(acorn()).not.toBeNull();
  advance(180000 - 5040);
  const result = saveUnifiedResult.mock.calls[0][0].rawResult;
  expect(result.trials[0]).toMatchObject({ assisted: true, assistType: "mouse", promptCount: 1, timeout: false });
  expect(result.score).toBe(3);
});

test.each(["easy", "medium"])("%s spawns every second even after an early hit or a timeout", (difficulty) => {
  startTraining(difficulty);
  advance(1020);
  advance(200);
  fireEvent.click(acorn());
  advance(790);
  expect(acorn()).not.toBeNull(); // Next onset is ~2008ms, rather than 1s after the hit.
  expect(screen.queryByAltText("點擊橡實提示")).not.toBeInTheDocument();
  expect(screen.getByTestId("srt-target")).toHaveAttribute("data-trial-index", "2");
  advance(1010);
  expect(acorn()).not.toBeNull();
  expect(screen.getByTestId("srt-target")).toHaveAttribute("data-trial-index", "3");
});

test.each([["hard", 1000], ["expert", 800]])("%s waits 3s between onsets and expires at its response window", (difficulty, visibleTime) => {
  startTraining(difficulty);
  advance(3020);
  expect(acorn()).toHaveStyle({ width: "118px" });
  advance(visibleTime);
  expect(acorn()).toBeNull();
  advance(3000 - visibleTime - 30);
  expect(acorn()).toBeNull();
  advance(40);
  expect(acorn()).not.toBeNull();
});

test.each([[0.01, 1000], [0.25, 1500], [0.45, 2000], [0.65, 2500]])(
  "advanced training can select interval %s → %sms", (random, interval) => {
    Math.random.mockReturnValue(random);
    startTraining("hard");
    advance(interval - 1);
    expect(acorn()).toBeNull();
    advance(21);
    expect(acorn()).not.toBeNull();
    advance(1000);
    expect(Boolean(acorn())).toBe(interval === 1000);
    advance(interval - 1000 + 20);
    expect(acorn()).not.toBeNull();
  }
);

test.each(["01", "02"].flatMap((version) => [[version, 0, 2000], [version, 0.99, 3000]]))("assessment %s random %s uses %sms onsets, independent of hit time", (version, random, interval) => {
  Math.random.mockReturnValue(random);
  if (version === "02") localStorage.setItem("srtTestLastVersion_child-srt", "01");
  startTest();
  advance(interval + 20);
  expect(acorn()).toHaveStyle({ width: "177px" });
  const target = screen.getByRole("button", { name: version === "01" ? "好葡萄" : "好蘋果" });
  expect(target).toContainElement(acorn());
  expect(target).toHaveStyle({ width: "251px", height: "251px" });
  expect(screen.queryByAltText("金色橡實")).not.toBeInTheDocument();
  advance(200);
  // The padded area around the image accepts the same response as the fruit.
  fireEvent.click(target);
  expect(useTestAttempt().checkpoint.mock.calls.at(-1)[0]).toMatchObject({
    trials: [expect.objectContaining({ action: "hit", itemSizePx: 177, falseClickCount: 0 })],
    behaviorRecords: [],
  });
  expect(acorn()).toBeInTheDocument(); // Presentation lasts the full window after a hit.
  advance(1000);
  expect(acorn()).toBeNull();
  for (let wait = 0; !acorn() && wait < 400; wait++) advance(10);
  advance(20);
  expect(acorn()).not.toBeNull();
  fireEvent.click(acorn());
  const secondTrial = useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[1];
  expect(secondTrial.stimulusIntervalMs).toBeGreaterThanOrEqual(interval);
  expect(secondTrial.stimulusIntervalMs).toBeLessThanOrEqual(interval + 16);
});

test("assessment records clicks during the empty gap", () => {
  startTest();
  fireEvent.click(screen.getByTestId("srt-game-area"));
  expect(useTestAttempt().checkpoint).toHaveBeenLastCalledWith(expect.objectContaining({
    behaviorRecords: [expect.objectContaining({ targetType: "background", falseClickCount: 1 })],
  }));
});

test("initial local checkpoint time cannot extend the eight-minute deadline", () => {
  useTestAttempt().checkpoint.mockImplementationOnce(() => jest.advanceTimersByTime(50));
  startTest(); advance(479949);
  expect(saveUnifiedResult).not.toHaveBeenCalled();
  advance(1);
  expect(saveUnifiedResult.mock.calls[0][0].rawResult.durationMs).toBe(480000);
});

test.each(["01", "02"])("formal %s uses actual onset RT, locks duplicate answers and closes at 1200ms", version => {
  if (version === "02") localStorage.setItem("srtTestLastVersion_child-srt", "01");
  startTest(); advance(3020);
  const pending = useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[0];
  expect(pending).toMatchObject({ trialValidity: "pending_window", stimulusOffsetMs: null, isCorrect: null, completed: false });
  advance(1199 - (performance.now() - pending.stimulusOnsetMs));
  const target = screen.getByTestId("srt-target");
  fireEvent.click(target); fireEvent.click(target);
  const response = useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials;
  expect(response).toHaveLength(1);
  expect(useTestAttempt().checkpoint.mock.calls.at(-1)[0].behaviorRecords).toHaveLength(1);
  expect(response[0]).toMatchObject({ action: "hit", reactionTime: 1199, stimulusId: pending.stimulusId });
  expect(acorn()).toBeVisible();
  advance(1); expect(acorn()).toBeNull();
  const final = useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[0];
  expect(final.stimulusOffsetMs - final.stimulusOnsetMs).toBe(1200);
  expect(final).toMatchObject({ trialValidity: "valid", completed: true });
  fireEvent.click(target); // Detached previous-Trial event cannot answer the next Trial.
  advance(1820);
  expect(useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[1]).toMatchObject({ action: "pending", isCorrect: null });
});

test.each(["hidden", "render", "frame-gap"])("formal technical %s retains acquisition without an omission or completion score", failure => {
  startTest();
  if (failure === "render") jest.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
  advance(3020);
  if (failure === "hidden") {
    jest.spyOn(document, "hidden", "get").mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
  }
  if (failure === "frame-gap") {
    jest.spyOn(performance, "now").mockReturnValue(performance.now() + 500);
    advance(20);
  }
  const raw = saveUnifiedResult.mock.calls[0][0].rawResult;
  expect(raw.status).toBe("interrupted");
  expect(raw.completed).toBe(false); expect(raw.score).toBeNull();
  expect(raw.completionReason).toMatch(/^technical_/);
  expect(raw.trials).toHaveLength(1);
  expect(raw.trials[0]).toMatchObject({ action: "technicalInvalid", isCorrect: null, timeout: false, missed: false, invalidResponse: true, completed: false });
  expect(raw.errorCount).toBe(0); expect(raw.scoring.summary.totalTrials).not.toBeGreaterThan(0);
});

test("a gesture begun on the previous stimulus cannot answer the next stimulus", () => {
  startTest(); advance(3020);
  fireEvent.pointerDown(screen.getByTestId("srt-target"));
  advance(3000);
  const next = screen.getByTestId("srt-target");
  expect(next).toHaveAttribute("data-trial-index", "2");
  fireEvent.click(next, { detail: 1 });
  expect(useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[1].action).toBe("pending");
  fireEvent.pointerDown(next); fireEvent.click(next, { detail: 1 });
  expect(useTestAttempt().checkpoint.mock.calls.at(-1)[0].trials[1].action).toBe("hit");
});

test("formal starts alternate 01 → 02 → 01 across visits, while training leaves the sequence alone", () => {
  const attempt = useTestAttempt();
  for (const [version, good, bad, name] of [
    ["01", "Grape_good.webp", "Grape_bad.webp", "葡萄"],
    ["02", "Apple_good.webp", "Apple_bad.webp", "蘋果"],
    ["01", "Grape_good.webp", "Grape_bad.webp", "葡萄"],
  ]) {
    startTest();
    expect(localStorage.getItem("srtTestLastVersion_child-srt")).toBe(version);
    expect(attempt.checkpoint).toHaveBeenLastCalledWith(expect.objectContaining({ testVersion: version, stimulusSetId: `test${version}`, stimulusName: name, protocolVersion: "3.0.0-pilot.1" }));
    for (let index = 0; index < 4; index += 1) {
      advance(3020);
      expect(acorn()).toHaveAttribute("src", index === 3 ? bad : good);
      expect(acorn()).toHaveStyle({ width: "177px" });
      fireEvent.click(acorn());
    }
    expect(attempt.checkpoint.mock.calls.at(-1)[0].trials.every((trial) => trial.testVersion === version)).toBe(true);
    cleanup(); // Leaving an already-started assessment still consumes its version.
    startTraining("medium");
    advance(1020);
    expect(acorn()).toHaveAttribute("src", "acorn.webp");
    expect(localStorage.getItem("srtTestLastVersion_child-srt")).toBe(version);
    cleanup();
  }
});

test.each(["all-correct", "mixed", "all-wrong"])("training completes a full hard session with %s responses", (pattern) => {
  startTraining("hard&level=4&stage=srt-response-matrix");
  const seen = new Set();
  const maxTicks = Math.ceil(SRT_TRAINING_SETTINGS.hard.totalTime / 100) + 100;
  for (let tick = 0; tick < maxTicks && !saveUnifiedResult.mock.calls.length; tick++) {
    advance(100);
    const stimulus = acorn();
    const index = screen.queryByTestId("srt-target")?.dataset.trialIndex;
    if (!stimulus || seen.has(index)) continue;
    seen.add(index);
    const shouldClick = screen.getByTestId("srt-target").getAttribute("aria-label") !== "壞掉橡實";
    const respondCorrectly = pattern === "all-correct" || (pattern === "mixed" && seen.size % 2 === 0);
    if (shouldClick === respondCorrectly) { advance(200); fireEvent.click(stimulus); }
  }
  expect(saveUnifiedResult).toHaveBeenCalledTimes(1);
  const raw = saveUnifiedResult.mock.calls[0][0].rawResult;
  expect(raw).toMatchObject({ completed: true, difficulty: "hard", stageId: "srt-response-matrix", trainingLevel: 4 });
  expect(raw.trials.length).toBeGreaterThan(40);
  const correct = raw.trials.filter((trial) => trial.isCorrect).length;
  if (pattern === "all-correct") expect(correct).toBe(raw.trials.length);
  if (pattern === "all-wrong") expect(correct).toBe(0);
  if (pattern === "mixed") { expect(correct).toBeGreaterThan(0); expect(correct).toBeLessThan(raw.trials.length); }
  expect(new Set(raw.trials.map((trial) => trial.trialIndex)).size).toBe(raw.trials.length);
});

test("training queue failure does not write a completion flag or show the ending", () => {
  saveUnifiedResult.mockImplementationOnce(() => { throw new DOMException("Full", "QuotaExceededError"); });
  jest.spyOn(console, "error").mockImplementation(() => {});
  startTraining("beginner&stage=unsafe-srt-stage"); advance(180000);
  expect(saveUnifiedResult).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem("ef_game_unsafe-srt-stage_completed")).toBeNull();
  expect(screen.queryByRole("region", { name: "結束動畫" })).not.toBeInTheDocument();
});
