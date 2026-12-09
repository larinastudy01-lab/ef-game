jest.mock("../utils/useAriResources", () => jest.requireActual("../testUtils/mockAriResources"));
import React, { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TestARI from "./TestPage_ARI";
import { useTestAttempt } from "../utils/useTestAttempt";
import { saveUnifiedResult } from "../utils/resultManager";
import { installAriNativeAudioDoubles } from "../testUtils/ariNativeAudioDoubles";
import { startTemporaryGameTesting } from "../temporaryGameTesting/runtime";
jest.mock("../utils/useTestAttempt", () => ({ useTestAttempt: jest.fn() }));
jest.mock("../utils/resultManager", () => ({ saveUnifiedResult: jest.fn() }));
jest.mock("../components/AriPractice", () => function Practice({ onComplete }) {
  return <button onClick={onComplete}>Start isolated formal test</button>;
});
let native, attempt;
const flush = () => act(async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); });
const advance = ms => act(async () => jest.advanceTimersByTime(ms));
const audio = () => native.audios[0];
const start = async (version = "01") => {
  startTemporaryGameTesting();
  render(<StrictMode><MemoryRouter initialEntries={[`/test-ari?gameTesting=1&testVersion=${version}`]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><TestARI /></MemoryRouter></StrictMode>);
  fireEvent.click(screen.getByRole("button", { name: "進入遊戲" })); await flush();
  fireEvent.click(screen.getByRole("button", { name: "下一步" }));
  fireEvent.click(screen.getByRole("button", { name: "Start isolated formal test" })); await flush(); await advance(500);
};
beforeEach(() => {
  jest.useFakeTimers(); jest.clearAllMocks(); localStorage.clear(); sessionStorage.clear(); native = installAriNativeAudioDoubles();
  attempt = { begin: jest.fn(() => ({ resultId: "anonymous-test-session" })), checkpoint: jest.fn(), interrupt: jest.fn(), complete: jest.fn(raw => raw) };
  useTestAttempt.mockReturnValue(attempt);
});
afterEach(async () => { cleanup(); await flush(); native.restore(); jest.restoreAllMocks(); jest.useRealTimers(); });
test("pre-onset NotAllowedError keeps the attempt and does not start RT", async () => {
  await start();
  await act(async () => { audio().play.mockRejectedValueOnce(new DOMException("Injected", "NotAllowedError")); audio().error = { code: 1 }; audio().onerror(); });
  await advance(200);
  expect(attempt.interrupt).not.toHaveBeenCalled(); expect(attempt.complete).not.toHaveBeenCalled();
  expect(screen.getByTestId("ari-assessment-stage")).toHaveAttribute("data-can-answer", "false");
  const before = audio().play.mock.calls.length;
  fireEvent.click(screen.getByRole("button", { name: "啟用聲音並繼續" })); expect(audio().play.mock.calls.length).toBe(before + 1);
  await flush(); act(() => audio().onplaying());
  expect(screen.getByTestId("ari-assessment-stage")).toHaveAttribute("data-can-answer", "true");
});
test("partial playback preserves earlier valid trials and creates no completion score", async () => {
  await start(); act(() => audio().onplaying()); await advance(200);
  fireEvent.click(document.querySelector("[data-answer-zone='true']"));
  await advance(420); await advance(260); await advance(500); act(() => audio().onplaying());
  await act(async () => { audio().currentTime = .1; audio().error = { code: 3 }; audio().onerror(); });
  expect(attempt.interrupt).toHaveBeenCalledWith("audio_partial_playback");
  const checkpoint = attempt.checkpoint.mock.calls.at(-1)[0]; expect(checkpoint.trials).toHaveLength(1);
  expect(checkpoint.audioPlaybackFailure).toMatchObject({ trialIndex: 2, partiallyPlayed: true, technicalInvalid: true });
  await advance(20000); expect(attempt.complete).not.toHaveBeenCalled(); expect(saveUnifiedResult).not.toHaveBeenCalled();
});
test("backgrounding is a technical interruption, never a scored miss on return", async () => {
  await start(); act(() => audio().onplaying());
  jest.spyOn(document, "visibilityState", "get").mockReturnValue("hidden"); fireEvent(document, new Event("visibilitychange")); await advance(10000);
  expect(attempt.interrupt).toHaveBeenCalledWith("audio_background_interruption");
  expect(attempt.checkpoint.mock.calls.at(-1)[0].trials).toEqual([]); expect(attempt.complete).not.toHaveBeenCalled();
});
test("no formal session begins until both stimuli decode", async () => {
  let release;
  window.AudioContext.mockImplementation(function Context() {
    this.state = "running"; this.close = jest.fn(async () => {});
    this.decodeAudioData = () => new Promise(resolve => { release = () => resolve({ duration: 1 }); });
  });
  await start(); expect(attempt.begin).not.toHaveBeenCalled(); expect(screen.getByRole("region", { name: "音訊準備" })).toBeInTheDocument(); expect(release).toBeDefined();
});
test.each(["01", "02"])("real runtime copy %s retains twenty trials, onset RT, correctness and scoring", async version => {
  await start(version);
  for (let index = 0; index < 20; index++) {
    const isFirstSound = audio().src === "blob:ari-test-1";
    act(() => audio().onplaying()); await advance(200);
    const expectedLabel = version === "01" ? isFirstSound ? "綿羊" : "小豬" : isFirstSound ? "猴子" : "乳牛";
    fireEvent.click(screen.getByAltText(expectedLabel).closest("button"));
    await advance(420);
    if (index < 19) { await advance(260); await advance(500); }
  }
  expect(attempt.complete).toHaveBeenCalledTimes(1);
  const result = attempt.complete.mock.calls[0][0];
  expect(result).toMatchObject({ totalTrials: 20, correctCount: 20, accuracy: 100, stars: 3 });
  expect(result.records).toHaveLength(20);
  expect(result.records.every(record => record.reactionTime === 200 && record.isCorrect && !record.timeout && record.allowReplay === false)).toBe(true);
  expect(attempt.interrupt).not.toHaveBeenCalled();
});
