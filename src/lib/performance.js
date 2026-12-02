// Names contain phases only: never record tokens, owner IDs, patient IDs or payloads.
export function measureSync(name, operation) {
  const start = typeof performance !== "undefined" ? performance.now() : 0;
  try { return operation(); }
  finally {
    try { performance.measure(`ef:${name}`, { start, end: performance.now() }); if (performance.getEntriesByName(`ef:${name}`).length > 100) performance.clearMeasures(`ef:${name}`); } catch { /* Optional diagnostic. */ }
  }
}
export async function measurePhase(name, operation) {
  const start = typeof performance !== "undefined" ? performance.now() : 0;
  try { return await operation(); }
  finally {
    if (typeof performance?.measure === "function") {
      try {
        performance.measure(`ef:${name}`, { start, end: performance.now() });
        const entries = performance.getEntriesByName(`ef:${name}`);
        if (entries.length > 100) performance.clearMeasures(`ef:${name}`);
      } catch { /* Older browsers still execute the operation normally. */ }
    }
  }
}
