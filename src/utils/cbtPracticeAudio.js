import intro from "../asset/voice/仔細看，記住亮起來的順序！.mp3";
import answer from "../asset/voice/換你囉！照剛剛的順序點一點！.mp3";
import correct from "../asset/voice/太棒了！你記住順序了！.mp3";
import retry from "../asset/voice/沒關係，再從一開始試試看！.mp3";
import passed from "../asset/voice/你學會了！準備開始挑戰吧！.mp3";
import { recordRuntimeError } from "./runtimeDiagnostics";

// Exact imports let the bundler resolve punctuation and encode asset URLs.
export const CBT_PRACTICE_AUDIO = { intro, answer, correct, retry, passed };
const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==";

export function createCBTPracticeAudioPlayer(clips = CBT_PRACTICE_AUDIO) {
  let cleanup = null;
  let audio = null;
  let unlocking = null;
  let generation = 0;
  const output = () => {
    if (!audio) {
      audio = new Audio();
      audio.preload = "auto";
      audio.setAttribute?.("playsinline", "");
    }
    return audio;
  };
  return {
    stop() { generation += 1; cleanup?.(); },
    // Must run synchronously inside the existing start/next/replay click. Reuse
    // this exact element through practice and formal prompts on iPad Safari.
    unlockFromGesture() {
      if (unlocking) return unlocking;
      if (cleanup) return Promise.resolve(); // Do not interrupt an ongoing cue.
      let timeout;
      try {
        const element = output();
        element.src = SILENCE;
        const played = element.play();
        if (!played?.then) { element.pause(); return Promise.resolve(); }
        unlocking = Promise.race([Promise.resolve(played), new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new DOMException("Audio unlock timed out", "TimeoutError")), 5000);
        })]).then(() => { if (element.src === SILENCE) element.pause(); })
          .finally(() => { clearTimeout(timeout); unlocking = null; });
      } catch (error) { unlocking = Promise.reject(error).finally(() => { unlocking = null; }); }
      // The actual cue still reports blocked/error and offers one explicit retry.
      void unlocking.catch(() => {});
      return unlocking;
    },
    dispose() {
      this.stop();
      if (audio) { audio.pause(); audio.removeAttribute?.("src"); audio.load?.(); audio = null; }
    },
    play(cue, { onEnded, onPlaying, onWaiting, onBlocked }, source = clips[cue]) {
      this.stop();
      const token = generation;
      if (unlocking) {
        void unlocking.catch(() => {}).then(() => {
          if (token === generation) this.play(cue, { onEnded, onPlaying, onWaiting, onBlocked }, source);
        });
        return;
      }
      try { output(); audio.src = source; audio.currentTime = 0; }
      catch { onBlocked("error"); return; }
      let stopped = false;
      let watchdog;
      const stop = () => {
        if (stopped) return;
        stopped = true;
        clearTimeout(watchdog);
        audio.onended = null;
        audio.onerror = null;
        audio.onplaying = null;
        audio.onwaiting = null;
        audio.onpause = null;
        audio.pause();
        cleanup = null;
      };
      const failed = (reason, error) => {
        if (stopped) return;
        recordRuntimeError(error || new DOMException("", "TimeoutError"), "audio");
        stop();
        onBlocked(reason);
      };
      cleanup = stop;
      audio.preload = "auto";
      audio.onended = () => { if (!stopped) { stop(); onEnded(); } };
      audio.onerror = () => failed("error", audio.error || new DOMException("", "NotSupportedError"));
      audio.onwaiting = () => { if (!stopped) onWaiting(); };
      audio.onpause = () => { if (!stopped) onWaiting(); };
      audio.onplaying = () => {
        if (stopped) return;
        clearTimeout(watchdog);
        watchdog = setTimeout(() => failed("error"),
          Number.isFinite(audio.duration) ? audio.duration * 1000 + 5000 : 30000);
        onPlaying();
      };
      // A stalled or rejected clip requires a user retry; it never silently
      // advances into sequence playback or starts the response deadline.
      watchdog = setTimeout(() => failed("error"), 15000);
      try {
        Promise.resolve(audio.play()).catch((error) =>
          failed(error?.name === "NotAllowedError" ? "blocked" : "error", error));
      } catch (error) {
        failed(error?.name === "NotAllowedError" ? "blocked" : "error", error);
      }
    },
  };
}
