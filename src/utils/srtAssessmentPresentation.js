// Formal SRT only. Training and practice do not use this gate or timing policy.
const decodedImages = new Map();
export const SRT_FRAME_GAP_LIMIT_MS = 100;

export function getSrtPresentationValidity(item, now, windowMs) {
  if (!Number.isFinite(item.stimulusOnsetMs)) return "not_presented";
  const elapsed = now - item.stimulusOnsetMs;
  if (elapsed < windowMs) return "truncated_window";
  if (elapsed - windowMs > SRT_FRAME_GAP_LIMIT_MS || now - item.lastFrameAt > SRT_FRAME_GAP_LIMIT_MS) return "technical_frame_gap";
  return null;
}

export function prepareSrtAssessmentImages(stimuli, signal) {
  return Promise.all(Object.values(stimuli).map(({ img }) => {
    if (!decodedImages.has(img)) {
      const pending = new Promise((resolve, reject) => {
        const image = new Image();
        const timer = setTimeout(() => reject(new Error("stimulus_load_timeout")), 15000);
        image.onerror = () => { clearTimeout(timer); reject(new Error("stimulus_load_failed")); };
        image.onload = async () => {
          try {
            if (image.decode) await image.decode();
            if (!image.naturalWidth) throw new Error("stimulus_decode_failed");
            clearTimeout(timer); resolve(image);
          } catch (error) { clearTimeout(timer); reject(error); }
        };
        image.src = img;
      }).catch(error => { decodedImages.delete(img); throw error; });
      decodedImages.set(img, pending);
    }
    return decodedImages.get(img);
  })).then(() => { if (signal.aborted) throw new Error("stimulus_load_cancelled"); });
}

export function srtResponseIsInWindow(onset, now, eventTime, windowMs) {
  if (!Number.isFinite(onset) || now < onset || now - onset >= windowMs) return false;
  // DOM event timestamps can be monotonic or legacy epoch milliseconds.
  const eventAt = eventTime > 1e12 ? eventTime - performance.timeOrigin : eventTime;
  return !Number.isFinite(eventAt) || eventAt >= onset;
}
