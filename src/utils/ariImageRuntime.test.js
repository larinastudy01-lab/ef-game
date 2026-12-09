import { createAriImageRuntime } from "./ariImageRuntime";

let images, runtime;
function image() {
  const element = document.createElement("img");
  Object.defineProperties(element, { complete: { configurable: true, value: true }, naturalWidth: { configurable: true, value: 1400 }, naturalHeight: { configurable: true, value: 1100 } });
  element.decode = jest.fn(async () => {});
  images.push(element);
  return element;
}
beforeEach(() => { jest.useFakeTimers(); images = []; runtime = createAriImageRuntime({ createImage: image, timeoutMs: 100 }); });
afterEach(() => { runtime.dispose(); jest.useRealTimers(); });
test("decode and the actual rendered image both gate readiness", async () => {
  let release;
  const root = document.createElement("div"), visible = image();
  visible.src = "pig.webp"; visible.decode.mockImplementation(() => new Promise(resolve => { release = resolve; })); root.append(visible);
  let ready = false;
  const prepared = runtime.prepare(["pig.webp"], { root }).then(() => { ready = true; });
  for (let i = 0; i < 10; i++) await Promise.resolve();
  expect(ready).toBe(false); expect(release).toBeDefined(); release(); await prepared; expect(ready).toBe(true);
});
test("zero natural size never becomes ready and retries are finite", async () => {
  runtime.dispose(); runtime = createAriImageRuntime({ createImage: () => { const e = image(); Object.defineProperty(e, "naturalWidth", { value: 0 }); return e; } });
  await expect(runtime.prepare(["missing.webp"])).rejects.toMatchObject({ name: "ImageDecodeError" });
  expect(images).toHaveLength(3);
  expect(images[2].getAttribute("src")).toBeNull();
});
test("a decode rejection retries the image with a fresh request", async () => {
  runtime.dispose(); runtime = createAriImageRuntime({ createImage: () => { const e = image(); if (images.length < 3) e.decode.mockRejectedValue(new DOMException("corrupt", "EncodingError")); return e; } });
  await runtime.prepare(["chicken.webp"]);
  expect(images).toHaveLength(3); expect(images[2].src).toContain("ariImageRetry=2");
});
test("native EncodingError remains an image diagnostic after retries", async () => {
  runtime.dispose(); runtime = createAriImageRuntime({ createImage: () => { const e = image(); e.decode.mockRejectedValue(new DOMException("corrupt", "EncodingError")); return e; } });
  await expect(runtime.prepare(["chicken.webp"])).rejects.toMatchObject({ name: "ImageDecodeError" });
  expect(images).toHaveLength(3);
});
test("leaving a route aborts a stalled decode and cannot report late readiness", async () => {
  runtime.dispose(); runtime = createAriImageRuntime({ createImage: () => { const e = image(); e.decode.mockImplementation(() => new Promise(() => {})); return e; } });
  const prepared = runtime.prepare(["chicken.webp"]);
  const rejected = expect(prepared).rejects.toMatchObject({ name: "AbortError" }); runtime.dispose(); await rejected;
  expect(jest.getTimerCount()).toBe(0);
});
test("current scene assets are reused and an old scene is released", async () => {
  await runtime.prepare(["pig.webp", "sheep.webp"]); await runtime.prepare(["pig.webp", "sheep.webp"]);
  expect(images).toHaveLength(2);
  await runtime.prepare(["cow.webp"]); await runtime.prepare(["pig.webp"]); expect(images).toHaveLength(4);
});
