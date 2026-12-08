import "../testSupport/srtPresentationFixture";
import React, { Profiler } from "react";
import { createHash } from "crypto";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TestSRT from "./TestPage_SRT";
import { useTestAttempt } from "../utils/useTestAttempt";
import { saveUnifiedResult } from "../utils/resultManager";

jest.mock("../utils/useTestAttempt", () => ({ useTestAttempt: jest.fn() }));
jest.mock("../utils/resultManager", () => ({ saveUnifiedResult: jest.fn() }));
jest.mock("../config/srtAudioConfig", () => ({ ...jest.requireActual("../config/srtAudioConfig"), SRT_ASSESSMENT_INTRO_CUES: [] }));
jest.mock("../components/SrtTestTutorial", () => ({ __esModule: true, default: ({ onReady }) => <button onClick={onReady}>通過試玩</button> }));
jest.mock("../utils/srtPracticeAudio", () => ({ ...jest.requireActual("../utils/srtPracticeAudio"), playSrtCue: jest.fn().mockResolvedValue("ended") }));

const advance = ms => act(() => jest.advanceTimersByTime(ms));
let checkpoint, animate, order;
function start(enabled, version = "01", commits = jest.fn()) {
  jest.useFakeTimers();
  const epoch = Date.parse("2026-12-08T00:00:00Z");
  jest.setSystemTime(epoch);
  // JSDOM's native rAF phase depends on wall time. Fix the synthetic frame clock too.
  jest.spyOn(performance, "now").mockImplementation(() => Date.now() - epoch);
  jest.spyOn(window, "requestAnimationFrame").mockImplementation(callback => setTimeout(() => callback(performance.now()), 16));
  jest.spyOn(window, "cancelAnimationFrame").mockImplementation(id => clearTimeout(id));
  localStorage.clear(); sessionStorage.clear();
  localStorage.setItem("currentChild", JSON.stringify({ childId: "synthetic-child" }));
  if (version === "02") localStorage.setItem("srtTestLastVersion_synthetic-child", "01");
  checkpoint = jest.fn(() => order.push("record"));
  useTestAttempt.mockReturnValue({ begin: jest.fn(), checkpoint, complete: raw => raw });
  saveUnifiedResult.mockClear();
  const view = render(<MemoryRouter initialEntries={[`/test-srt?srtTouchFeedback=${enabled ? 1 : 0}`]}
    future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Profiler id="assessment" onRender={commits}><TestSRT /></Profiler>
  </MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "進入遊戲" }));
  fireEvent.click(screen.getByRole("button", { name: "跳過動畫" }));
  fireEvent.click(screen.getByRole("button", { name: "通過試玩" }));
  return view;
}
beforeEach(() => {
  order = [];
  jest.spyOn(Math, "random").mockReturnValue(0.25);
  animate = jest.fn(() => ({ cancel: jest.fn() }));
  Element.prototype.animate = animate;
});
afterEach(() => { cleanup(); jest.restoreAllMocks(); delete Element.prototype.animate; jest.useRealTimers(); });

test("background feedback adds no game renders or records and item feedback is scheduled after RT/checkpoint", () => {
  const commits = jest.fn();
  start(true, "01", commits);
  const area = screen.getByTestId("srt-game-area");
  const initialCommits = commits.mock.calls.length;
  fireEvent.click(area, { clientX: 23, clientY: 31 });
  expect(checkpoint.mock.calls.at(-1)[0].behaviorRecords).toHaveLength(1);
  advance(20);
  expect(commits).toHaveBeenCalledTimes(initialCommits);
  expect(animate).toHaveBeenCalledTimes(1);
  advance(2000);
  const before = performance.now();
  const frameCount = window.requestAnimationFrame.mock.calls.length;
  order.length = 0;
  fireEvent.click(screen.getByTestId("srt-target"), { clientX: 81, clientY: 91 });
  expect(order).toEqual(["record"]);
  expect(window.requestAnimationFrame).toHaveBeenCalledTimes(frameCount + 1);
  expect(checkpoint.mock.invocationCallOrder.at(-1)).toBeLessThan(window.requestAnimationFrame.mock.invocationCallOrder.at(-1));
  const trial = checkpoint.mock.calls.at(-1)[0].trials[0];
  expect(trial.reactionTime).toBe(Math.round(before - trial.stimulusOnsetMs));
  expect(trial).not.toHaveProperty("touchFeedback");
  expect(animate).toHaveBeenCalledTimes(1);
  advance(20);
  expect(animate).toHaveBeenCalledTimes(2);
  expect(animate.mock.calls[1][0][0].transform).toBe("translate(69px, 79px) scale(1)");
});

test("starting the next Trial cancels an active ripple instead of waiting for it", () => {
  start(true);
  advance(3950); // First item has disappeared; second onset is near 4016 ms.
  fireEvent.click(screen.getByTestId("srt-game-area"), { clientX: 40, clientY: 50 });
  advance(20);
  const active = animate.mock.results.at(-1).value;
  expect(active.cancel).not.toHaveBeenCalled();
  advance(70);
  expect(screen.getByTestId("srt-target")).toHaveAttribute("data-trial-index", "2");
  expect(active.cancel).toHaveBeenCalledTimes(1);
});

test.each(["01", "02"])("assessment %s keeps identical full-session Trials, onsets, RT, errors, score and stars with feedback on/off", version => {
  const run = enabled => {
    start(enabled, version);
    const started = performance.now();
    for (let index = 0; index < 16; index++) {
      for (let wait = 0; wait < 400 && !screen.queryByTestId("srt-target"); wait++) advance(10);
      const target = screen.queryByTestId("srt-target");
      expect(target).toBeInTheDocument();
      advance(80);
      if (index % 4 === 0) {
        fireEvent.click(screen.getByTestId("srt-game-area"), { clientX: 1, clientY: 1 });
        advance(10);
        fireEvent.click(screen.getByTestId("srt-game-area"), { clientX: 2, clientY: 2 });
      }
      if (index % 3 !== 2) fireEvent.click(target, { clientX: 80, clientY: 90 });
      // Identical onset-relative response times, independent of the effect duration.
      advance(500);
    }
    advance(480000 - (performance.now() - started));
    expect(saveUnifiedResult).toHaveBeenCalledTimes(1);
    const result = JSON.parse(JSON.stringify(saveUnifiedResult.mock.calls[0][0].rawResult));
    expect(result.durationMs).toBe(480000);
    expect(result.trials.some(trial => trial.action === "hit")).toBe(true);
    expect(result.trials.some(trial => trial.action === "clickedRotten")).toBe(true);
    expect(result.trials.some(trial => trial.action === "miss")).toBe(true);
    expect(result.trials.some(trial => trial.falseClickCount > 0)).toBe(true);
    expect(result.trials.some(trial => trial.repeatedClickCount > 0)).toBe(true);
    expect(screen.getByAltText("SRT 關卡圖示")).toHaveAttribute("src", "SRT_icon.webp");
    cleanup(); jest.useRealTimers();
    return result;
  };
  const withFeedback = run(true);
  expect(animate).toHaveBeenCalled();
  animate.mockClear();
  const withoutFeedback = run(false);
  expect(animate).not.toHaveBeenCalled();
  withFeedback.trials.forEach((trial, index) => expect(trial).toEqual(withoutFeedback.trials[index]));
  const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
  expect(hash(withFeedback)).toBe(hash(withoutFeedback));
});
