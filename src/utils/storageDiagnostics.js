import { resultDatabaseStatistics } from "./resultStore";
import { getReliabilityDiagnostics, getReliabilityStatistics } from "./reliabilityDiagnostics";
import { getAriAudioDiagnostics } from "./ariAudioDiagnostics";
import { getDurableStorageState, isEFStorageKey } from "./resultStorageRuntime";
import { getResultSyncState } from "./resultSync";
import { getRuntimeDiagnostics } from "./runtimeDiagnostics";
// Read-only, aggregate diagnostics. Never export keys, answers or identities.
export async function getStorageDiagnostics() {
  const measure = (storage) => {
    let bytes = 0;
    const groups = { outbox: 0, history: 0, progress: 0, archive: 0, conflict: 0, other: 0 };
    let efGameBytes = 0;
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      const size = 2 * (key.length + (storage.getItem(key) || "").length);
      bytes += size;
      if (isEFStorageKey(key)) efGameBytes += size;
      const group = key.startsWith("efGameResultOutbox:") ? "outbox"
        : key === "efGameResults" || key.startsWith("result:") ? "history"
        : key.startsWith("ef_training_progress") ? "progress"
          : key.startsWith("efGameResultMirrorArchive:") ? "archive"
            : key.startsWith("efGameResultMirrorConflict:") ? "conflict" : "other";
      groups[group] += size;
    }
    return { approximateUtf16Bytes: bytes, entries: storage.length, efGameBytes, otherProjectBytes: bytes - efGameBytes, groups };
  };
  const capture = async (read) => { try { return await read(); } catch (error) { return { error: error.name }; } };
  return {
    capturedAt: new Date().toISOString(),
    reliability: getReliabilityDiagnostics(),
    apiStatistics: getReliabilityStatistics(),
    audio: getAriAudioDiagnostics(),
    localStorage: await capture(() => measure(window.localStorage)),
    sessionStorage: await capture(() => measure(window.sessionStorage)),
    originEstimate: await capture(() => navigator.storage?.estimate?.() || null),
    indexedDBCount: await capture(async () => (await window.indexedDB?.databases?.())?.length ?? null),
    indexedDB: getDurableStorageState().enabled ? await capture(resultDatabaseStatistics) : null,
    migration: getDurableStorageState(),
    sync: getResultSyncState(),
    runtime: getRuntimeDiagnostics(),
    cacheCount: await capture(async () => window.caches ? (await window.caches.keys()).length : null),
    serviceWorkerCount: await capture(async () => navigator.serviceWorker
      ? (await navigator.serviceWorker.getRegistrations()).length : null),
  };
}
