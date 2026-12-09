import { APP_VERSION } from "../config/appVersion";

const KEY = "ef-game:runtime-errors:v1";
const events = [];
const types = new Set(["render", "runtime", "promise", "chunk", "resource", "cache", "audio"]);
// Retain only bundler filenames + positions, never messages, function arguments,
// full URLs, query strings, component props, child identifiers or auth tokens.
export function recordRuntimeError(error, type = "runtime") {
  const frames = String(error?.stack || "").split("\n").flatMap(line => {
    const match = line.match(/(?:\/|\\)((?:main|\d+)\.[a-f\d]+(?:\.chunk)?\.js|bundle\.js):(\d+):(\d+)/i);
    return match ? [`${match[1]}:${match[2]}:${match[3]}`] : [];
  }).slice(0, 8);
  const pathname = window.location.pathname.replace(process.env.PUBLIC_URL || "", "");
  const route = pathname.match(/^\/(?:test|training|result)-(?:srt|pm|cbt|ari|lb|dccs)(?:\/|$)/i)?.[0]
    || (["/", "/login", "/game-menu", "/test-map", "/child-select", "/mode-select"].includes(pathname) ? pathname : "/other");
  const event = { type: types.has(type) ? type : "runtime", at: new Date().toISOString(),
    version: APP_VERSION, build: /^[a-f0-9]{7,40}$/i.test(process.env.REACT_APP_GIT_COMMIT || "") ? process.env.REACT_APP_GIT_COMMIT : "local",
    route, name: ["TypeError", "ReferenceError", "RangeError", "SyntaxError", "ChunkLoadError", "Error", "NotAllowedError", "NotSupportedError", "EncodingError", "TimeoutError", "AbortError"].includes(error?.name) ? error.name : "Error", frames,
    mediaErrorCode: type === "audio" && [1, 2, 3, 4].includes(error?.code) ? error.code : null };
  events.push(event);
  if (events.length > 30) events.shift();
  try { window.sessionStorage.setItem(KEY, JSON.stringify(events)); } catch { /* Diagnostics cannot break recovery. */ }
  return event;
}
export function getRuntimeDiagnostics() {
  try { return JSON.parse(window.sessionStorage.getItem(KEY) || "[]"); } catch { return [...events]; }
}
export const isChunkError = error => error?.name === "ChunkLoadError"
  || /Loading (?:CSS )?chunk|Failed to fetch dynamically imported module|Importing a module script failed/.test(error?.message || "");

export function observeRuntimeErrors(onFatal) {
  const error = event => {
    if (event.target && event.target !== window) {
      recordRuntimeError(null, "resource");
      return; // Media/illustrations have their own controls; do not invent a network failure.
    }
    const cause = event.error || new Error();
    recordRuntimeError(cause, isChunkError(cause) ? "chunk" : "runtime");
    onFatal(cause);
  };
  const rejection = event => {
    const cause = event.reason || new Error();
    recordRuntimeError(cause, isChunkError(cause) ? "chunk" : "promise");
    onFatal(cause);
  };
  window.addEventListener("error", error, true);
  window.addEventListener("unhandledrejection", rejection);
  return () => { window.removeEventListener("error", error, true); window.removeEventListener("unhandledrejection", rejection); };
}
