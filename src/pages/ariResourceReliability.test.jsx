import React, { StrictMode } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import TestARI from "./TestPage_ARI";
import TrainingARI from "./TrainingPage_ARI";
import { installAriNativeAudioDoubles } from "../testUtils/ariNativeAudioDoubles";
import { startTemporaryGameTesting } from "../temporaryGameTesting/runtime";

const mockGates = [], mockCancel = jest.fn();
const mockPrepare = (sources, root, ready, failed) => mockGates.push({ sources, root, ready, failed });
jest.mock("../utils/useAriResources", () => ({ useAriResources: () => ({ prepare: mockPrepare, cancel: mockCancel }) }));
jest.mock("../components/AriPractice", () => ({ onComplete }) => <button onClick={onComplete}>Start formal</button>);
const mockAttempt = { begin: jest.fn(() => ({ resultId: "synthetic" })), checkpoint: jest.fn(), interrupt: jest.fn(), complete: jest.fn(raw => raw) };
const mockTraining = { current: { checkpoint: jest.fn(), suspend: jest.fn() } };
jest.mock("../utils/useTestAttempt", () => ({ useTestAttempt: () => mockAttempt }));
jest.mock("../utils/useResultAcquisitionIdentity", () => ({ useResultAcquisitionIdentity: () => mockTraining }));
jest.mock("../utils/resultManager", () => ({ saveUnifiedResult: jest.fn() }));

let native;
const flush = () => act(async () => { for (let i = 0; i < 40; i++) await Promise.resolve(); });
const advance = ms => act(async () => jest.advanceTimersByTime(ms));
const mount = training => render(<StrictMode><MemoryRouter initialEntries={[training ? "/training-ari?difficulty=medium&gameTesting=1" : "/test-ari?gameTesting=1&testVersion=01"]}
  future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>{training ? <TrainingARI /> : <TestARI />}</MemoryRouter></StrictMode>);
async function enter(training = false) {
  startTemporaryGameTesting(); mount(training);
  fireEvent.click(screen.getByRole("button", { name: "進入遊戲", exact: true })); await flush();
  if (training) fireEvent.click(screen.getByRole("button", { name: "跳過動畫", exact: true }));
  fireEvent.click(screen.getByRole("button", { name: "下一步", exact: true }));
  if (!training) fireEvent.click(screen.getByRole("button", { name: "Start formal" }));
  await flush(); await advance(0);
}
beforeEach(() => { jest.useFakeTimers(); jest.clearAllMocks(); mockGates.length = 0; localStorage.clear(); sessionStorage.clear(); native = installAriNativeAudioDoubles(); });
afterEach(async () => { cleanup(); await flush(); native.restore(); jest.restoreAllMocks(); jest.useRealTimers(); });

test("formal preflight waits for decoded pictures without beginning a research attempt", async () => {
  await enter(); await advance(30000);
  expect(mockAttempt.begin).not.toHaveBeenCalled(); expect(native.audios[0].play).toHaveBeenCalledTimes(1);
  await act(async () => mockGates.at(-1).failed(new DOMException("missing", "ImageLoadError")));
  expect(mockAttempt.begin).not.toHaveBeenCalled(); expect(mockAttempt.complete).not.toHaveBeenCalled();
});
test.each([false, true])("%s per-trial readiness holds the full delay and starts RT only on actual audio onset", async training => {
  await enter(training);
  if (!training) { await act(async () => mockGates.at(-1).ready()); await flush(); await advance(0); }
  await advance(30000);
  const stage = screen.getByTestId(training ? "ari-training-stage" : "ari-assessment-stage");
  expect(stage).toHaveAttribute("data-resource-state", "loading"); expect(stage).toHaveAttribute("data-can-answer", "false");
  expect(mockGates.at(-1).root).toBe(stage);
  await act(async () => mockGates.at(-1).ready());
  await advance(499); expect(native.audios[0].play).toHaveBeenCalledTimes(1);
  await advance(1); expect(native.audios[0].play).toHaveBeenCalledTimes(2); expect(stage).toHaveAttribute("data-can-answer", "false");
  act(() => native.audios[0].onplaying()); expect(stage).toHaveAttribute("data-resource-state", "playing");
  await advance(200); fireEvent.click(stage.querySelector("[data-answer-zone]"));
  const recorder = training ? mockTraining.current : mockAttempt;
  expect(recorder.checkpoint.mock.calls.at(-1)[0].trials[0].reactionTime).toBe(200);
  expect(stage).toHaveAttribute("data-resource-state", "completed");
});
test("an image failure after answering preserves the identical original Trial and halts before the next stimulus", async () => {
  await enter(); await act(async () => mockGates.at(-1).ready()); await flush(); await advance(0);
  await act(async () => mockGates.at(-1).ready()); await advance(500); act(() => native.audios[0].onplaying());
  await advance(200); fireEvent.click(document.querySelector("[data-answer-zone]"));
  const original = JSON.stringify(mockAttempt.checkpoint.mock.calls.at(-1)[0].trials);
  fireEvent.error(screen.getByAltText("小豬")); await flush(); await advance(10000);
  const raw = mockAttempt.checkpoint.mock.calls.find(([data]) => data.resourceDiagnostics)?.[0];
  expect(JSON.stringify(raw.trials)).toBe(original); expect(mockAttempt.interrupt).toHaveBeenCalledWith("image_rendering_failed");
  expect(mockAttempt.complete).not.toHaveBeenCalled(); expect(native.audios[0].play).toHaveBeenCalledTimes(2);
});
test("leaving during image loading cannot start audio from a stale callback", async () => {
  await enter(true); const ready = mockGates.at(-1).ready; cleanup(); await flush();
  await act(async () => ready()); await advance(10000);
  expect(native.audios[0].play).toHaveBeenCalledTimes(1); expect(native.contexts[0].close).toHaveBeenCalled();
});
