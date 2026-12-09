import { createAriAudioRuntime } from "./ariAudioRuntime";
import { installAriNativeAudioDoubles } from "../testUtils/ariNativeAudioDoubles";
let native, runtime, diagnostic;
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
beforeEach(() => {
  jest.useFakeTimers(); native = installAriNativeAudioDoubles(); diagnostic = jest.fn();
  runtime = createAriAudioRuntime({ assets: { "pig.mp3": "pig" }, diagnostic });
});
afterEach(() => { runtime.dispose(); native.restore(); jest.restoreAllMocks(); jest.useRealTimers(); });
const prepare = () => runtime.prepareFromGesture(["pig.mp3", "sheep.mp3"]);
test("fast next waits for the pending gesture activation instead of reporting NotAllowed", async () => {
  const first = prepare();
  // The context is created synchronously by the gesture, but resume/play and
  // asset decoding have not completed yet.
  const ready = runtime.prepare(["pig.mp3"]);
  let settled = false; void ready.then(() => { settled = true; });
  expect(settled).toBe(false); await first; await ready; expect(settled).toBe(true);
});
test("activation calls resume and play within the gesture; preload awaits real decode", async () => {
  const ready = prepare();
  expect(native.contexts[0].resume).toHaveBeenCalledTimes(1);
  expect(native.audios[0].play).toHaveBeenCalledTimes(1);
  await ready;
  expect(native.contexts).toHaveLength(1); expect(native.audios).toHaveLength(1);
  expect(native.contexts[0].decodeAudioData).toHaveBeenCalledTimes(2);
  expect(native.requests).toHaveLength(2);
  await prepare(); expect(native.requests).toHaveLength(2);
});
test("twenty stimuli reuse one element and decoded assets, with RT only on playing", async () => {
  await prepare();
  for (let index = 0; index < 20; index++) {
    const onset = jest.fn();
    const played = runtime.play(index % 2 ? "sheep.mp3" : "pig.mp3", { onPlaying: onset, trialIndex: index + 1 });
    expect(onset).not.toHaveBeenCalled(); native.audios[0].onplaying();
    expect(onset).toHaveBeenCalledTimes(1); native.audios[0].onended(); await played;
  }
  expect(native.requests).toHaveLength(2); expect(native.audios).toHaveLength(1); expect(native.contexts).toHaveLength(1);
});
test.each(["AbortError", "TimeoutError", "NetworkError"])("pre-onset %s retries without an early onset", async name => {
  await prepare(); const audio = native.audios[0], onset = jest.fn();
  audio.play.mockRejectedValueOnce(new DOMException("Injected", name));
  const played = runtime.play("pig.mp3", { onPlaying: onset });
  await flush(); expect(onset).not.toHaveBeenCalled(); jest.advanceTimersByTime(200); await flush();
  audio.onplaying(); audio.onended(); await played; expect(onset).toHaveBeenCalledTimes(1);
  expect(diagnostic.mock.calls.some(([event]) => event.retryCount === 1)).toBe(true);
});
test("permission rejection requires a new gesture, never a timer retry", async () => {
  await prepare(); const audio = native.audios[0];
  audio.play.mockRejectedValueOnce(new DOMException("Injected", "NotAllowedError"));
  await expect(runtime.play("pig.mp3")).rejects.toMatchObject({ name: "NotAllowedError", partiallyPlayed: false });
  const count = audio.play.mock.calls.length; jest.advanceTimersByTime(20000); expect(audio.play).toHaveBeenCalledTimes(count);
  const ready = prepare(); expect(audio.play).toHaveBeenCalledTimes(count + 1); await ready;
});
test("partial playback is never replayed", async () => {
  await prepare(); const audio = native.audios[0]; const played = runtime.play("pig.mp3");
  const rejected = expect(played).rejects.toMatchObject({ name: "EncodingError", partiallyPlayed: true });
  audio.onplaying(); audio.currentTime = .2; audio.error = { code: 3 }; audio.onerror(); await rejected;
  expect(audio.play).toHaveBeenCalledTimes(2);
});
test("a progressed media clock precludes retry even before playing arrives", async () => {
  await prepare(); const audio = native.audios[0]; const played = runtime.play("pig.mp3");
  const rejected = expect(played).rejects.toMatchObject({ partiallyPlayed: true });
  audio.currentTime = .05; audio.error = { code: 2 }; audio.onerror(); await rejected;
});
test("startup stalls have a bounded retry budget", async () => {
  await prepare(); const played = runtime.play("pig.mp3");
  const rejected = expect(played).rejects.toMatchObject({ name: "TimeoutError", retryCount: 2, partiallyPlayed: false });
  jest.advanceTimersByTime(24400); await rejected; expect(native.audios[0].play).toHaveBeenCalledTimes(4);
});
test("intentional stop cancels callbacks, closes context and releases blobs", async () => {
  await prepare(); const onset = jest.fn(); const played = runtime.play("pig.mp3", { onPlaying: onset });
  const rejected = expect(played).rejects.toMatchObject({ cancelled: true }); runtime.dispose(); await rejected;
  jest.advanceTimersByTime(30000); expect(onset).not.toHaveBeenCalled();
  expect(native.contexts[0].close).toHaveBeenCalledTimes(1); expect(native.revoked).toHaveLength(2);
});
test("bad MIME and HTTP failures are classified before trial start", async () => {
  global.fetch.mockResolvedValueOnce({ ...native.response(), headers: { get: () => "text/html" } });
  await expect(prepare()).rejects.toMatchObject({ name: "NotSupportedError" });
  global.fetch.mockResolvedValue({ ...native.response(), ok: false, status: 503 });
  await expect(runtime.prepare(["missing.mp3"])).rejects.toMatchObject({ name: "NetworkError", httpStatus: 503 });
});
test("a late rejection from a superseded play request cannot cancel its successful retry", async () => {
  await prepare(); const audio = native.audios[0]; let rejectOld;
  audio.play.mockImplementationOnce(() => new Promise((_, reject) => { rejectOld = reject; }));
  const played = runtime.play("pig.mp3");
  jest.advanceTimersByTime(8200); audio.onplaying();
  rejectOld(new DOMException("Old operation", "AbortError")); await flush();
  audio.onended(); await expect(played).resolves.toBeUndefined();
});
test("a decoder rejection is surfaced, never accepted as readiness", async () => {
  const ready = prepare(); native.contexts[0].decodeAudioData.mockRejectedValue(new DOMException("Corrupt", "EncodingError"));
  await expect(ready).rejects.toMatchObject({ name: "EncodingError" });
});
