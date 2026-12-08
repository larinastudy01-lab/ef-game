import { prepareSrtAssessmentImages, srtResponseIsInWindow, getSrtPresentationValidity } from "./srtAssessmentPresentation";

afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });
test("deadline policy distinguishes an incomplete final window, exact complete window and device stall", () => {
  expect(getSrtPresentationValidity({}, 480000, 1200)).toBe("not_presented");
  expect(getSrtPresentationValidity({ stimulusOnsetMs: 479000, lastFrameAt: 479984 }, 480000, 1200)).toBe("truncated_window");
  expect(getSrtPresentationValidity({ stimulusOnsetMs: 478800, lastFrameAt: 479984 }, 480000, 1200)).toBeNull();
  expect(getSrtPresentationValidity({ stimulusOnsetMs: 478800, lastFrameAt: 479000 }, 480000, 1200)).toBe("technical_frame_gap");
});
test("formal preload waits for both actual loads and decodes, caches successes and retries failures", async () => {
  const images = [];
  jest.spyOn(window, "Image").mockImplementation(() => {
    const image = { naturalWidth: 100, decode: jest.fn().mockResolvedValue() }; images.push(image); return image;
  });
  const stimuli = { normal: { img: "unique-good" }, rotten: { img: "unique-bad" } };
  const signal = new AbortController().signal;
  let ready = false;
  const first = prepareSrtAssessmentImages(stimuli, signal).then(() => { ready = true; });
  expect(images).toHaveLength(2); expect(ready).toBe(false);
  await images[0].onload(); expect(ready).toBe(false);
  await images[1].onload(); await first; expect(ready).toBe(true);
  await prepareSrtAssessmentImages(stimuli, signal); expect(images).toHaveLength(2);
  const broken = prepareSrtAssessmentImages({ normal: { img: "broken" } }, signal);
  images[2].onerror(); await expect(broken).rejects.toThrow("stimulus_load_failed");
  const retry = prepareSrtAssessmentImages({ normal: { img: "broken" } }, signal);
  await images[3].onload(); await retry;
});
test("load timeout, decode rejection and cancellation never open a formal window", async () => {
  jest.useFakeTimers(); const images = [];
  jest.spyOn(window, "Image").mockImplementation(() => {
    const image = { naturalWidth: 100, decode: jest.fn().mockRejectedValue(new Error("decode")) }; images.push(image); return image;
  });
  const timeout = prepareSrtAssessmentImages({ normal: { img: "timeout" } }, new AbortController().signal);
  const assertion = timeout.catch(error => error.message);
  jest.advanceTimersByTime(15000); expect(await assertion).toBe("stimulus_load_timeout");
  const decode = prepareSrtAssessmentImages({ normal: { img: "decode" } }, new AbortController().signal);
  const decodeAssertion = decode.catch(error => error.message); await images[1].onload(); expect(await decodeAssertion).toBe("decode");
  const controller = new AbortController(); controller.abort();
  await expect(prepareSrtAssessmentImages({}, controller.signal)).rejects.toThrow("cancelled");
});
test("response gate rejects stale events, pre-onset, exactly-at-deadline and late responses", () => {
  expect(srtResponseIsInWindow(1000, 1199, 1199, 1200)).toBe(true);
  expect(srtResponseIsInWindow(1000, 2199, 2199, 1200)).toBe(true);
  expect(srtResponseIsInWindow(1000, 2200, 2200, 1200)).toBe(false);
  expect(srtResponseIsInWindow(1000, 2500, 2500, 1200)).toBe(false);
  expect(srtResponseIsInWindow(1000, 1100, 900, 1200)).toBe(false);
  expect(srtResponseIsInWindow(null, 1100, 1100, 1200)).toBe(false);
});
