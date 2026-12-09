// Route-owned, bounded image readiness. No persistent cache or research storage.
const fault = name => new DOMException(name, name);
export const ARI_RESOURCE_STATES = ["loading", "ready", "playing", "completed", "error"];

export function createAriImageRuntime({ createImage = () => new Image(), timeoutMs = 15000 } = {}) {
  const entries = new Map(), pending = new Set();
  let disposed = false;
  function decode(image, signal) {
    return new Promise((resolve, reject) => {
      let timer, finished = false;
      const finish = error => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        image.removeEventListener("load", loaded);
        image.removeEventListener("error", failed);
        signal?.removeEventListener("abort", aborted);
        pending.delete(aborted);
        if (error) reject(error); else resolve(image);
      };
      const aborted = () => finish(fault("AbortError"));
      const failed = () => finish(fault("ImageLoadError"));
      const loaded = async () => {
        try {
          if (typeof image.decode === "function") await image.decode();
          if (!image.complete || !image.naturalWidth || !image.naturalHeight) throw fault("ImageDecodeError");
          if (disposed || signal?.aborted) { aborted(); return; }
          finish();
        } catch { finish(fault("ImageDecodeError")); }
      };
      if (disposed || signal?.aborted) { aborted(); return; }
      pending.add(aborted);
      image.addEventListener("load", loaded, { once: true });
      image.addEventListener("error", failed, { once: true });
      signal?.addEventListener("abort", aborted, { once: true });
      timer = setTimeout(() => finish(fault("ImageTimeoutError")), timeoutMs);
      if (image.complete) void loaded();
    });
  }
  function load(src) {
    if (entries.has(src)) return entries.get(src);
    const task = (async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (disposed) throw fault("AbortError");
        const image = createImage();
        image.loading = "eager";
        image.decoding = "async";
        const url = new URL(src, document.baseURI);
        if (attempt) url.searchParams.set("ariImageRetry", String(attempt));
        image.src = url.href;
        try { await decode(image); return image; }
        catch (error) { image.removeAttribute("src"); if (disposed || attempt === 2) throw error; }
      }
      throw fault("ImageLoadError");
    })();
    entries.set(src, task);
    void task.catch(() => { if (entries.get(src) === task) entries.delete(src); });
    return task;
  }
  async function prepare(sources, { root, signal } = {}) {
    const unique = [...new Set(sources.filter(Boolean))];
    // Keep only the current scene (and its next stimulus pair). Never all tasks.
    for (const key of entries.keys()) if (!unique.includes(key)) entries.delete(key);
    // Sequential decoding limits transient image/decoder memory on tablets.
    for (const src of unique) {
      if (disposed || signal?.aborted) throw fault("AbortError");
      const image = await load(src);
      if (root) {
        const original = new URL(src, document.baseURI).href;
        const elements = [...root.querySelectorAll("img")].filter(element => element.src === original || element.src === image.src);
        for (const element of elements) {
          element.loading = "eager";
          if (element.src !== image.src) element.src = image.src;
          await decode(element, signal);
        }
      }
    }
    // These limits are ownership limits; the browser controls its HTTP cache.
    while (entries.size > 8) entries.delete(entries.keys().next().value);
  }
  return { prepare, dispose() { disposed = true; pending.forEach(cancel => cancel()); pending.clear(); entries.clear(); } };
}
