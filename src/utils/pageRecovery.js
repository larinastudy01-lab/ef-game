import { waitForDurableStorage } from "./resultStorageRuntime";
import { getResultSyncState } from "./resultSync";
import { recordRuntimeError } from "./runtimeDiagnostics";

// Only known EF worker URLs inside this deployment. Never unregister a worker
// belonging to another GitHub Pages project or clear origin-wide caches/IDB.
export async function retireLegacyWorkers() {
  if (!navigator.serviceWorker) return;
  const base = new URL((process.env.PUBLIC_URL || "") + "/", window.location.origin);
  const known = ["service-worker.js", "sw.js"].map(file => new URL(file, base).href);
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter(registration => registration.scope === base.href
      && [registration.active, registration.waiting, registration.installing].some(worker => known.includes(worker?.scriptURL)))
      .map(registration => registration.unregister()));
  } catch (error) { recordRuntimeError(error, "cache"); }
}

export async function prepareRecoveryReload() {
  // Unmount cleanup has already checkpointed an interrupted attempt. A failed
  // local commit must be recovered before a reload can discard its live closure.
  await waitForDurableStorage();
  const state = getResultSyncState();
  if (state.storageError || state.pendingWrites || state.durabilityPending) throw new Error("LocalSavePending");
  await retireLegacyWorkers();
  const url = new URL(window.location.href);
  url.searchParams.set("_ef_reload", String(Date.now()));
  window.location.replace(url.href); // Explicit action only; no automatic reload loop.
}
