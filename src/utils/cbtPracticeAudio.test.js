import { createCBTPracticeAudioPlayer } from "./cbtPracticeAudio";

let outputs;
beforeEach(() => {
  jest.useFakeTimers(); outputs = [];
  jest.spyOn(global, "Audio").mockImplementation(() => {
    const element = { src: "", duration: 1, currentTime: 0, pause: jest.fn(), load: jest.fn(), setAttribute: jest.fn(),
      removeAttribute: jest.fn(), play: jest.fn(() => Promise.resolve()) };
    outputs.push(element); return element;
  });
});
afterEach(() => { jest.restoreAllMocks(); jest.clearAllTimers(); jest.useRealTimers(); });
const callbacks = () => ({ onPlaying: jest.fn(), onWaiting: jest.fn(), onEnded: jest.fn(), onBlocked: jest.fn() });

test("gesture calls play immediately; asynchronous cues reuse that same element without overlapping", async () => {
  const player = createCBTPracticeAudioPlayer({ intro: "intro.mp3", answer: "answer.mp3" });
  const unlock = player.unlockFromGesture();
  expect(outputs).toHaveLength(1);
  const element = outputs[0];
  expect(element.play).toHaveBeenCalledTimes(1); // Before awaiting anything.
  await unlock;
  const first = callbacks(), second = callbacks();
  player.play("intro", first);
  element.onplaying();
  const staleEnd = element.onended;
  player.play("answer", second);
  staleEnd();
  expect(first.onEnded).not.toHaveBeenCalled();
  expect(outputs).toHaveLength(1);
  expect(element.src).toBe("answer.mp3");
  element.onplaying(); element.onended();
  expect(second.onEnded).toHaveBeenCalledTimes(1);
  expect(first.onPlaying).toHaveBeenCalledTimes(1);
  expect(element.onended).toBeNull();
  player.dispose(); expect(element.load).toHaveBeenCalled();
});
test("rapid navigation cancels a cue waiting for gesture permission", async () => {
  const player = createCBTPracticeAudioPlayer({ intro: "intro.mp3" });
  const unlock = player.unlockFromGesture(), cb = callbacks();
  player.play("intro", cb);
  player.dispose();
  await unlock; await Promise.resolve(); await Promise.resolve();
  expect(outputs[0].play).toHaveBeenCalledTimes(1);
  expect(cb.onPlaying).not.toHaveBeenCalled();
  expect(cb.onEnded).not.toHaveBeenCalled();
});
test.each(["NotAllowedError", "NotSupportedError"])("%s requires explicit replay, never advances or loops", async name => {
  const player = createCBTPracticeAudioPlayer({ intro: "intro.mp3" });
  await player.unlockFromGesture();
  outputs[0].play.mockRejectedValueOnce(new DOMException("synthetic", name));
  const cb = callbacks(); player.play("intro", cb);
  await Promise.resolve();
  jest.advanceTimersByTime(60000);
  expect(cb.onBlocked).toHaveBeenCalledTimes(1);
  expect(cb.onEnded).not.toHaveBeenCalled();
  expect(outputs[0].play).toHaveBeenCalledTimes(2);
  player.dispose();
});
