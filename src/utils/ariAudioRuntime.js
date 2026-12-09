import { recordAriAudioDiagnostic } from "./ariAudioDiagnostics";

export const ARI_AUDIO_RUNTIME_VERSION = "1.1.0";
export const ARI_AUDIO_CACHE = "ef-game:ari-audio:v1";
// A silent PCM frame unlocks this exact media element in the user's click handler.
const SILENCE = "data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==";
const errorOf = (name, message) => new DOMException(message || name, name);
const cancelledError = () => Object.assign(errorOf("AbortError", "Intentional cancellation"), { cancelled: true });
const now = () => performance.now();

// One route-owned media element + one decoder context. The response-time origin
// remains the HTMLMediaElement `playing` event, exactly as in the existing task.
export function createAriAudioRuntime({ assets = {}, mode = "test", diagnostic = recordAriAudioDiagnostic } = {}) {
  let audio, context, disposed = false, unlocked = false, unlocking, active, generation = 0;
  const entries = new Map(), controllers = new Set(), objectURLs = new Set();
  let identity = {};
  let pinned = new Set();
  const trim = (keep) => {
    for (const [src, entry] of entries) {
      if (entries.size <= 6) break;
      if (!entry.ready || pinned.has(src) || active?.src === src || src === keep) continue;
      URL.revokeObjectURL(entry.url); objectURLs.delete(entry.url); entries.delete(src);
    }
  };
  const log = (stage, detail = {}) => {
    try { diagnostic({ ...identity, mode, stage, contextState: context?.state, ...detail }); } catch { /* Telemetry must never affect a trial. */ }
  };
  const assetId = src => assets[src] || "ari_audio";
  function bounded(promise, ms, onTimeout) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => {
      timer = window.setTimeout(() => { onTimeout?.(); reject(errorOf("TimeoutError")); }, ms);
    })]).finally(() => window.clearTimeout(timer));
  }
  function ensureObjects() {
    if (disposed) throw errorOf("AbortError");
    if (!audio) {
      audio = new Audio();
      audio.preload = "auto";
      audio.setAttribute("playsinline", "");
    }
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw errorOf("NotSupportedError");
      context = new Context();
    }
  }
  function stop() {
    generation += 1;
    active?.cancel();
  }
  function unlockFromGesture() {
    // No await before resume()/play(): Safari needs the original click stack.
    try {
      ensureObjects();
      const resumed = context.state === "running" ? Promise.resolve() : context.resume();
      if (unlocking) return unlocking;
      stop();
      unlocked = false;
      audio.src = SILENCE;
      const played = audio.play();
      unlocking = bounded(Promise.all([resumed, played]), 5000).then(() => {
        if (disposed) throw errorOf("AbortError");
        if (context.state !== "running") throw errorOf("NotAllowedError");
        audio.pause();
        unlocked = true;
        log("unlocked");
      }).catch(error => { log("unlock_failed", { error }); throw error; }).finally(() => { unlocking = null; });
      return unlocking;
    } catch (error) { log("unlock_failed", { error }); return Promise.reject(error); }
  }
  async function load(src) {
    if (entries.has(src)) return entries.get(src);
    const task = (async () => {
      ensureObjects();
      const started = now();
      const decoder = context;
      let cache;
      try { cache = await bounded(Promise.resolve(window.caches?.open(ARI_AUDIO_CACHE)), 2000); } catch { /* Private mode: memory cache still works. */ }
      for (let retryCount = 0; retryCount < 3; retryCount += 1) {
        const controller = new AbortController();
        controllers.add(controller);
        try {
          if (disposed) throw errorOf("AbortError");
          let response;
          if (retryCount === 0 && cache) { try { response = await bounded(cache.match(src), 2000); } catch { /* Fall through to fetch. */ } }
          response ||= await bounded(fetch(src, { signal: controller.signal, credentials: "same-origin" }), 15000, () => controller.abort());
          const httpStatus = response.status;
          const mime = (response.headers.get("content-type") || "").split(";")[0];
          if (!response.ok) {
            const error = errorOf("NetworkError");
            Object.defineProperty(error, "httpStatus", { value: httpStatus });
            throw error;
          }
          if (!/^(audio\/|application\/octet-stream)/.test(mime)) throw errorOf("NotSupportedError");
          const copy = response.clone();
          const bytes = await bounded(response.arrayBuffer(), 15000, () => controller.abort());
          // Decode completion is mandatory. preload='auto' alone is not readiness.
          const decoded = await bounded(new Promise((resolve, reject) => {
            const pending = decoder.decodeAudioData(bytes.slice(0), resolve, reject);
            pending?.then(resolve, reject);
          }), 10000);
          if (!decoded || !Number.isFinite(decoded.duration) || decoded.duration <= 0) throw errorOf("EncodingError");
          if (disposed) throw errorOf("AbortError");
          const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
          objectURLs.add(url);
          // Bundler content hashes in each URL are the asset version key.
          if (cache) { try {
            await cache.put(src, copy);
            const keys = await cache.keys();
            // Bound only our media cache. Never touch result IndexedDB or other caches.
            for (const key of keys.slice(0, Math.max(0, keys.length - 64))) await cache.delete(key);
          } catch { /* A full media cache must not block the durable result store. */ } }
          log("decoded", { assetId: assetId(src), httpStatus, loadDurationMs: now() - started, retryCount });
          return { url, duration: decoded.duration, ready: true };
        } catch (error) {
          log("load_failed", { assetId: assetId(src), error, httpStatus: error.httpStatus, loadDurationMs: now() - started, retryCount });
          if (cache) { try { await cache.delete(src); } catch { /* Only this audio key. */ } }
          if (disposed || error.name === "NotSupportedError" || retryCount === 2) throw error;
        } finally { controllers.delete(controller); }
      }
      return null;
    })();
    entries.set(src, task);
    task.then(entry => { if (!disposed) { entries.set(src, entry); trim(src); } }, () => { if (entries.get(src) === task) entries.delete(src); });
    return task;
  }
  function prepareFromGesture(sources) {
    pinned = new Set(sources);
    const permission = unlockFromGesture();
    return Promise.all([permission, ...sources.map(load)]);
  }
  async function prepare(sources) {
    // Fast skip/next can beat the gesture's native play Promise. Wait for that
    // activation instead of misclassifying a still-unlocking player as blocked.
    if (unlocking) await unlocking;
    if (!unlocked || context?.state !== "running") throw errorOf("NotAllowedError");
    pinned = new Set(sources);
    await Promise.all(sources.map(load));
  }
  function play(src, { signal, onPlaying, onPlayback, trialIndex, maxStartRetries = 2, loop = false, volume = 1 } = {}) {
    stop();
    const token = generation;
    let cancelled = false, cancelCurrent;
    const cancel = () => { cancelled = true; cancelCurrent?.(); };
    const run = (entry) => new Promise((resolve, reject) => {
      if (disposed || cancelled || token !== generation || signal?.aborted) { reject(cancelledError()); return; }
      if (!unlocked) { reject(errorOf("NotAllowedError")); return; }
      let retryCount = 0, started = false, settled = false, timer, retryTimer, requestedAt, startVersion = 0;
      const clearHandlers = () => {
        window.clearTimeout(timer); window.clearTimeout(retryTimer);
        audio.onplaying = null; audio.onended = null; audio.onerror = null;
        audio.onpause = null; audio.onwaiting = null; audio.onstalled = null;
      };
      const finish = (error) => {
        if (settled) return;
        settled = true;
        startVersion += 1;
        clearHandlers();
        signal?.removeEventListener("abort", abort);
        audio.pause();
        onPlayback?.(false);
        if (active?.token === token) active = null;
        if (error) reject(error); else resolve();
      };
      const abort = () => {
        finish(cancelledError());
      };
      cancelCurrent = abort;
      active = { token, src, cancel: abort };
      const fail = (error) => {
        if (settled) return;
        // Even if 'playing' was delayed, a progressed media clock precludes replay.
        const partiallyPlayed = started || audio.currentTime > 0;
        log("play_failed", { assetId: assetId(src), trialIndex, error, retryCount, partiallyPlayed,
          playRequestedAt: requestedAt, durationMs: now() - requestedAt, mediaErrorCode: audio.error?.code });
        if (!partiallyPlayed && retryCount < maxStartRetries && ["AbortError", "TimeoutError", "NetworkError"].includes(error.name)) {
          startVersion += 1; // Ignore late rejections from the superseded play request.
          clearHandlers(); audio.pause(); retryCount += 1;
          retryTimer = window.setTimeout(begin, 200);
        } else {
          Object.defineProperties(error, { partiallyPlayed: { value: partiallyPlayed }, retryCount: { value: retryCount } });
          finish(error);
        }
      };
      const begin = () => {
        if (cancelled || disposed || token !== generation) { abort(); return; }
        const thisStart = ++startVersion;
        const failure = error => { if (thisStart === startVersion) fail(error); };
        requestedAt = now();
        audio.src = entry.url;
        audio.loop = loop;
        audio.volume = volume;
        audio.currentTime = 0;
        audio.onplaying = () => {
          if (settled) return;
          if (started) {
            window.clearTimeout(timer);
            timer = window.setTimeout(() => failure(errorOf("PlaybackInterrupted")), Math.max(0, entry.duration - audio.currentTime) * 1000 + 4000);
            onPlayback?.(true);
            return;
          }
          started = true;
          window.clearTimeout(timer);
          // Capture RT immediately in the existing handler, before diagnostics/UI.
          onPlaying?.();
          onPlayback?.(true);
          log("playing", { assetId: assetId(src), trialIndex, retryCount, playRequestedAt: requestedAt, playbackStartedAt: now() });
          if (!loop) timer = window.setTimeout(() => failure(errorOf("TimeoutError")), entry.duration * 1000 + 4000);
        };
        audio.onended = () => started ? finish() : failure(errorOf("PlaybackInterrupted"));
        audio.onerror = () => failure(errorOf(({ 1: "AbortError", 2: "NetworkError", 3: "EncodingError", 4: "NotSupportedError" })[audio.error?.code] || "NotSupportedError"));
        audio.onpause = () => { if (started && audio.paused && !audio.ended) failure(errorOf("PlaybackInterrupted")); };
        audio.onwaiting = audio.onstalled = () => {
          if (started) { window.clearTimeout(timer); timer = window.setTimeout(() => failure(errorOf("PlaybackInterrupted")), 4000); }
        };
        timer = window.setTimeout(() => failure(errorOf("TimeoutError")), 8000);
        log("play_requested", { assetId: assetId(src), trialIndex, retryCount, playRequestedAt: requestedAt });
        try { Promise.resolve(audio.play()).catch(failure); } catch (error) { failure(error); }
      };
      signal?.addEventListener("abort", abort, { once: true });
      begin();
    });
    const cached = entries.get(src);
    const entry = cached?.ready ? cached : load(src);
    const promise = unlocking ? unlocking.then(() => entry).then(run) : cached?.ready ? run(cached) : entry.then(run);
    signal?.addEventListener("abort", cancel, { once: true });
    return promise.finally(() => signal?.removeEventListener("abort", cancel));
  }
  return {
    prepareFromGesture, prepare, play, stop,
    isReady: sources => unlocked && context?.state === "running" && sources.every(src => entries.get(src)?.ready),
    setIdentity: value => { identity = value; },
    diagnostic: log,
    dispose() {
      disposed = true; stop(); controllers.forEach(controller => controller.abort());
      objectURLs.forEach(url => URL.revokeObjectURL(url)); objectURLs.clear(); entries.clear();
      if (context && context.state !== "closed") void context.close().catch(() => {});
      if (audio) { audio.pause(); audio.removeAttribute?.("src"); audio.load?.(); }
      audio = null;
    },
  };
}
