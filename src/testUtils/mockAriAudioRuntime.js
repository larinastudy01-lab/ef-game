// Protocol/UI suites control individual media events. Runtime fault injection is
// covered separately with the real runtime and native API doubles.
import { playAriPracticeAudio } from "../utils/ariPracticeAudio";

export function createAriAudioRuntime() {
  let active;
  const stop = () => active?.abort();
  return {
    prepareFromGesture: () => Promise.resolve(), prepare: () => Promise.resolve(),
    isReady: () => true,
    setIdentity: () => {}, diagnostic: () => {}, stop, dispose: stop,
    play(src, { signal, onPlaying, onPlayback, loop, volume } = {}) {
      stop();
      const controller = new AbortController();
      active = controller;
      const abort = () => controller.abort();
      if (signal?.aborted) controller.abort();
      signal?.addEventListener("abort", abort, { once: true });
      return playAriPracticeAudio(src, controller.signal, playing => {
        onPlayback?.(playing);
        if (playing) onPlaying?.();
      }, { loop, volume }).catch(error => {
        if (controller.signal.aborted) error.cancelled = true;
        throw error;
      }).finally(() => signal?.removeEventListener("abort", abort));
    },
  };
}
