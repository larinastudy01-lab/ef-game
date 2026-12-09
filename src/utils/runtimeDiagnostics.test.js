import { getRuntimeDiagnostics, recordRuntimeError } from "./runtimeDiagnostics";

test("runtime diagnostics retain build frame positions without error messages, URL secrets or identifiers", () => {
  const secret = "PRIVATE-CHILD-TOKEN";
  const error = new TypeError(secret);
  error.stack = `TypeError: ${secret}\n at run (https://example.invalid/ef-game/site/static/js/123.abcd1234.chunk.js:9:20)\n at https://example.invalid/private-${secret}.js:1:2`;
  const event = recordRuntimeError(error, "render");
  expect(event.frames).toEqual(["123.abcd1234.chunk.js:9:20"]);
  expect(JSON.stringify(getRuntimeDiagnostics())).not.toContain(secret);
  expect(event).toMatchObject({ type: "render", name: "TypeError", version: "0.2.0" });
});
