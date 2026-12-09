import { getPatientById, saveGameResultToCloud } from "../lib/database";
import { supabase } from "../lib/supabaseClient";
import { createBehavioralId } from "../analytics/trials/buildBehavioralHierarchy";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";
import { completeActiveRecommendation, readActiveRecommendation } from "../analytics/recommendation/onlineRecommendation";
import { recordTrainingStageProgress } from "./trainingStageProgress";
import { measureSync } from "../lib/performance";
import { observeVerifiedAuth } from "../lib/accessVerification";
import { acknowledgeDurableResult, classifyStorageError, getDurableStorageState, isDurableResultStorageEnabled,
  isResultStorageReady, probeDurableResultStorage, queueDurableResult, readDurableOutbox,
  RESULT_STORAGE_EVENT, retryDurableStorage, switchDurableResultOwner, isEFStorageKey,
  migrateLegacyResultStorage, refreshResultStorageView, heartbeatDurableResult, updateDurableResultSyncPhase, waitForDurableStorage } from "./resultStorageRuntime";
import { withResultStoreLease, readRecommendationJobs, acknowledgeRecommendationJob, updateRecommendationRetry } from "./resultStore";
import { canRetrySync, planSyncRetry } from "./syncRetryPolicy";
import { recordReliabilityEvent } from "./reliabilityDiagnostics";
import { isSessionExpiredError } from "../lib/authErrors";
import { recordRuntimeError } from "./runtimeDiagnostics";

export const RESULT_OUTBOX_PREFIX = "efGameResultOutbox:";
export const RESULT_SYNC_EVENT = "ef-game-result-sync";
const TAB_KEY = "efGameResultSyncTab";
const RETRY_MS = 30000;
const STALE_ATTEMPT_MS = 60000;
const liveAttempts = new Set();
const attemptLocks = new Map();
const MIRROR_OWNER_KEY = "efGameResultMirrorOwner";
const MIRROR_ARCHIVE_PREFIX = "efGameResultMirrorArchive:";
const MIRROR_CONFLICT_PREFIX = "efGameResultMirrorConflict:";
const fallbackTabId = createBehavioralId();
let accountId = null;
let worker = null;
let syncScheduled = null;
let retryTimer = null;
const storageFailures = new Map();
const recommendationRetryAfter = new Map();
let recommendationPending = 0;
let lastConfirmedAt = null;

async function persistSyncMetadata(entry, phase, code, metadata = {}) {
  if (isDurableResultStorageEnabled()) return updateDurableResultSyncPhase(entry, phase, code, metadata);
  const key = `${RESULT_OUTBOX_PREFIX}${entry.result.resultId}`;
  const current = JSON.parse(localStorage.getItem(key) || "null");
  if (current?.revision !== entry.revision || current.ownerId !== entry.ownerId) return false;
  localStorage.setItem(key, JSON.stringify({ ...current, syncPhase: phase, syncErrorCode: code, ...metadata }));
  return true;
}

function storageErrorKind(error) {
  if (error?.name === "QuotaExceededError" || /quota/i.test(error?.message || "")) return "quota";
  if (error?.name === "SecurityError") return "denied";
  return "unknown";
}

const currentStorageFailures = () => [...storageFailures.entries()].filter(([, failure]) =>
  !failure.ownerId || failure.ownerId === accountId);

// Display mirrors are shared by legacy result readers. Move them out of those
// readers' keys on an account boundary, retaining the exact strings for the
// original account. The durable upload outbox is never moved or deleted here.
const MIRROR_VERSION_KEY = "efGameResultMirrorVersion";
const MIRROR_VERSION = "2";
const isOriginalMirror = (key) => key === "efGameResults" || key.startsWith("result:")
  || /^(ari|cbt|dccs|lb|pm|srt)(Test|Training)Result$/.test(key)
  || /^(current|selected)(Child|Patient)(Id)?$/.test(key);
const isResultMirror = (key) => isOriginalMirror(key)
  || /^(latest)?(ari|cbt|dccs|lb|pm|srt|pictureMemory)(Test|Training)?Result(?:_|$|Mode|Version)/i.test(key)
  || /^(DCCS|LB)_(TRAINING_)?RESULT$/.test(key)
  || /^ef_(game_)?(ari|cbt|dccs|lb|pm|srt)_/i.test(key)
  || /^ef_test_(ari|cbt|dccs|lb|pm|srt)_completed(?:_|$)/i.test(key)
  || /^(activeChild|childId|patientId|childrenProfiles|ef_active_patient(_id|_version)?)$/.test(key);
const storageKeys = (storage) => Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(Boolean);

function switchResultMirrors(nextOwnerId) {
  [localStorage, sessionStorage].forEach((storage) => {
    const previousOwner = storage.getItem(MIRROR_OWNER_KEY);
    const currentVersion = storage.getItem(MIRROR_VERSION_KEY) === MIRROR_VERSION;
    const changed = previousOwner !== nextOwnerId;
    const keys = storageKeys(storage);
    keys.filter(isResultMirror).forEach((key) => {
      if (!changed && (currentVersion || isOriginalMirror(key))) return;
      const value = storage.getItem(key);
      if (value === null) return; // Another tab may already have archived this key.
      let owner = previousOwner;
      if (!currentVersion && !isOriginalMirror(key)) {
        // Old expanded aliases were never covered by the owner marker. Retain
        // explicit ownership only; ambiguous legacy data stays unassigned.
        let source;
        try { source = JSON.parse(value); } catch { source = null; }
        const sources = Array.isArray(source) ? source : [source];
        const owners = sources.map((item) => item?.syncOwnerId || item?.rawResult?.syncOwnerId || item?.guardian_id);
        owner = owners.length && owners.every((id) => id && id === owners[0]) ? owners[0] : null;
      }
      const archivedKey = MIRROR_ARCHIVE_PREFIX + (owner || "unassigned") + ":" + encodeURIComponent(key);
      const previous = storage.getItem(archivedKey);
      if (previous !== null && previous !== value) {
        // Never overwrite an older acquisition history left by a legacy reader.
        const conflictKey = MIRROR_CONFLICT_PREFIX + (owner || "unassigned") + ":" + encodeURIComponent(key) + ":" + createBehavioralId();
        storage.setItem(conflictKey, previous);
        if (storage.getItem(conflictKey) !== previous) throw new Error("Result mirror conflict not acknowledged");
      }
      storage.setItem(archivedKey, value);
      if (storage.getItem(archivedKey) !== value) throw new Error("Result mirror archive not acknowledged");
      storage.removeItem(key);
    });
    if (nextOwnerId) {
      const prefix = MIRROR_ARCHIVE_PREFIX + nextOwnerId + ":";
      storageKeys(storage).filter((key) => key.startsWith(prefix)).forEach((key) => {
        const restoredKey = decodeURIComponent(key.slice(prefix.length));
        const value = storage.getItem(key);
        if (!isResultMirror(restoredKey) || value === null) return;
        const current = storage.getItem(restoredKey);
        if (current !== null && current !== value) return; // Preserve both histories for review.
        storage.setItem(restoredKey, value);
        if (storage.getItem(restoredKey) !== value) throw new Error("Result mirror restore not acknowledged");
        storage.removeItem(key); // Verified move, never an outbox key.
      });
      storage.setItem(MIRROR_OWNER_KEY, nextOwnerId);
    } else storage.removeItem(MIRROR_OWNER_KEY);
    storage.setItem(MIRROR_VERSION_KEY, MIRROR_VERSION);
  });
}

export function areResultMirrorsReady(ownerId = accountId) {
  if (!ownerId || ownerId !== accountId) return false;
  if (isDurableResultStorageEnabled()) return isResultStorageReady(ownerId);
  try {
    return [localStorage, sessionStorage].every((storage) =>
      storage.getItem(MIRROR_OWNER_KEY) === ownerId && storage.getItem(MIRROR_VERSION_KEY) === MIRROR_VERSION);
  } catch { return false; }
}

export const getResultSyncAccountId = () => accountId;

export function reportResultStorageFailure(error, { source = "cache", retry, ownerId = accountId } = {}) {
  storageFailures.set(source, { error, retry, ownerId });
  notify();
}

export function reportResultStorageRecovered(source) {
  if (storageFailures.delete(source)) notify();
}

export async function retryResultStorage({ automatic = false } = {}) {
  if (isTemporaryGameTesting()) return getResultSyncState();
  if (isDurableResultStorageEnabled()) {
    if (automatic && Date.now() < getDurableStorageState().nextRetryAt) return getResultSyncState();
    try {
      if (!isResultStorageReady(accountId)) await switchDurableResultOwner(accountId);
      await retryDurableStorage({ automatic });
    } catch { notify(); return getResultSyncState(); }
  }
  const failures = currentStorageFailures().sort(([a], [b]) => Number(b === "mirrors") - Number(a === "mirrors"));
  for (const [source, failure] of failures) {
    if (isTemporaryGameTesting()) break;
    // A newer save or account change may supersede an earlier retry.
    if (storageFailures.get(source) !== failure || (failure.ownerId && failure.ownerId !== accountId)) continue;
    if (source.startsWith("cache:") && accountId && !areResultMirrorsReady()) continue;
    try {
      if (failure.retry) await failure.retry(failure.syncUpdate);
      else if (isDurableResultStorageEnabled()) await probeDurableResultStorage();
      else {
        // Legacy callers without a retry still need a real read/write check.
        for (const storage of [localStorage, sessionStorage]) {
          const key = `efGameStorageProbe:${createBehavioralId()}`;
          storage.setItem(key, "1");
          try { if (storage.getItem(key) !== "1") throw new Error("Storage write not acknowledged"); }
          finally { storage.removeItem(key); }
        }
      }
      if (storageFailures.get(source) === failure) storageFailures.delete(source);
    } catch (error) {
      if (storageFailures.get(source) === failure) failure.error = error;
    }
  }
  notify();
  return getResultSyncState();
}

export function getResultSyncTabId() {
  try {
    let tabId = sessionStorage.getItem(TAB_KEY);
    if (!tabId) { tabId = fallbackTabId; sessionStorage.setItem(TAB_KEY, tabId); }
    return tabId;
  } catch {
    return fallbackTabId;
  }
}

export function readResultOutbox() {
  if (isDurableResultStorageEnabled()) return readDurableOutbox();
  const entries = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith(RESULT_OUTBOX_PREFIX)) continue;
    try {
      const entry = JSON.parse(localStorage.getItem(key));
      if (entry?.result?.resultId && key === `${RESULT_OUTBOX_PREFIX}${entry.result.resultId}`) {
        entries.push(entry);
      }
    } catch {
      // Never delete a damaged record automatically; leave it available for recovery.
    }
  }
  return entries;
}

export function getResultSyncState() {
  if (isDurableResultStorageEnabled()) {
    const durable = getDurableStorageState(), entries = readDurableOutbox();
    const syncFailed = entries.some(entry => entry.syncPhase === "SYNC_FAILED");
    const failures = currentStorageFailures();
    const [source, failure] = failures[0] || [];
    const error = durable.error || (failure && classifyStorageError(failure.error, "indexedDB", source));
    return { pending: entries.filter((entry) => !entry.activeTabId).length, active: entries.filter((entry) => entry.activeTabId).length,
      signedIn: Boolean(accountId), online: navigator.onLine !== false, syncing: Boolean(worker),
      storageError: Boolean(error), storageErrorCode: error?.code || null,
      storageErrorKind: error?.code?.includes("QuotaExceeded") ? "quota" : error?.code === "StoragePermissionDenied" ? "denied" : error ? "unknown" : null,
      storageErrorSource: error?.stage === "completion" ? "cache:completion" : error?.stage || source, storageArea: error?.area || null,
      syncErrorCode: navigator.onLine === false ? "NetworkOffline"
        : entries.some(entry => entry.syncErrorCode === "SessionExpired") ? "SessionExpired"
          : syncFailed ? "DatabaseSyncFailed" : null,
      recommendationPending,
      permanentFailed: entries.filter(entry => entry.retryClass === "permanent_failed").length,
      retryExhausted: entries.filter(entry => entry.retryClass === "retry_exhausted").length,
      unexpectedFailed: entries.filter(entry => entry.retryClass === "unexpected_failed").length,
      syncFailures: syncFailureSummary(entries),
      retryCount: Math.max(0, ...entries.map(entry => entry.retryCount || 0)),
      nextRetryAt: entries.some(entry => entry.nextRetryAt) ? Math.min(...entries.filter(entry => entry.nextRetryAt).map(entry => entry.nextRetryAt)) : null,
      lastConfirmedAt: durable.lastConfirmedAt || lastConfirmedAt,
      lifecycleStatus: error ? "STORAGE_FAILED" : worker ? "SYNCING" : syncFailed ? "SYNC_FAILED" : entries.some(entry => !entry.activeTabId) ? "PENDING_SYNC" : entries.length ? "IN_PROGRESS" : "SYNCED",
      unsafeToContinue: Boolean(error) || Boolean(accountId && !durable.ready),
      durabilityPending: durable.finalSavesPending, pendingWrites: durable.pendingWrites,
      migrationPending: durable.migrating, initialized: durable.initialized };
  }
  try {
    localStorage.getItem(MIRROR_OWNER_KEY); // Detect denied reads even with an empty outbox.
    const entries = readResultOutbox().filter((entry) => !entry.ownerId || entry.ownerId === accountId);
    const failures = currentStorageFailures();
    const [storageErrorSource, failure] = failures.find(([source]) => source.startsWith("outbox:")) || failures[0] || [];
    return {
      pending: entries.filter((entry) => !entry.activeTabId).length,
      active: entries.filter((entry) => entry.activeTabId).length,
      online: navigator.onLine !== false,
      syncing: Boolean(worker),
      signedIn: Boolean(accountId),
      syncErrorCode: entries.some(entry => entry.syncErrorCode === "SessionExpired") ? "SessionExpired"
        : entries.some(entry => entry.syncPhase === "SYNC_FAILED") ? "DatabaseSyncFailed" : null,
      permanentFailed: entries.filter(entry => entry.retryClass === "permanent_failed").length, lastConfirmedAt,
      retryExhausted: entries.filter(entry => entry.retryClass === "retry_exhausted").length,
      unexpectedFailed: entries.filter(entry => entry.retryClass === "unexpected_failed").length,
      syncFailures: syncFailureSummary(entries),
      storageError: failures.length > 0,
      storageErrorKind: failure ? storageErrorKind(failure.error) : null,
      storageErrorSource,
      unsafeToContinue: failures.some(([source]) => source.startsWith("outbox:") || source === "read" || source === "mirrors"),
    };
  } catch (error) {
    return { pending: 0, active: 0, online: navigator.onLine !== false, syncing: false, storageError: true,
      storageErrorKind: storageErrorKind(error), storageErrorSource: "read", unsafeToContinue: true };
  }
}

// No payloads, account/child IDs or server messages in developer diagnostics.
function syncFailureSummary(entries) {
  return entries.filter(entry => entry.syncPhase === "SYNC_FAILED").map(entry => ({
    retryClass: entry.retryClass, failureKind: entry.failureKind || null,
    code: entry.lastErrorCode || entry.syncErrorCode || null, httpStatus: entry.lastHttpStatus || null,
    retryCount: entry.retryCount || 0, lastAttemptAt: entry.lastAttemptAt || null, nextRetryAt: entry.nextRetryAt || null,
  }));
}

function notify() {
  window.dispatchEvent(new CustomEvent(RESULT_SYNC_EVENT));
}

export function assertResultStorageCapacity() {
  if (isDurableResultStorageEnabled()) return probeDurableResultStorage();
  const key = `efGameStorageCapacityProbe:${fallbackTabId}`;
  try {
    localStorage.setItem(key, "0".repeat(1024));
    if (localStorage.getItem(key)?.length !== 1024) throw new Error("Storage write not acknowledged");
    storageFailures.delete("outbox:capacity");
  } catch (error) {
    reportResultStorageFailure(error, { source: "outbox:capacity", retry: assertResultStorageCapacity });
    throw error;
  } finally { localStorage.removeItem(key); }
}

export function queueGameResult(result, options = {}) {
  if (isTemporaryGameTesting()) return null;
  const ownerId = options.ownerId !== undefined
    ? options.ownerId
    : result.rawResult?.syncOwnerId !== undefined ? result.rawResult.syncOwnerId : accountId;
  const entry = {
    result: { ...result, syncStatus: "pending", syncState: {
      gameResult: "pending", researchHierarchy: "pending",
      expectedTrialCount: result.trials?.length || 0, verifiedTrialCount: null,
    } },
    ownerId,
    activeTabId: options.activeTabId || null,
    revision: createBehavioralId(),
    updatedAt: new Date().toISOString(),
    recommendation: options.recommendation !== undefined ? options.recommendation
      : result.session?.mode === "training" ? readActiveRecommendation(result.child?.childId) : null,
  };
  if (isDurableResultStorageEnabled()) {
    const durable = queueDurableResult(entry);
    Object.defineProperty(entry, "durable", { value: durable });
    void durable.then((outcome) => {
      if (outcome?.written !== 0) recordReliabilityEvent({ attemptId: result.resultId, game: result.game?.gameId, mode: result.session?.mode,
        stage: "local.commit", kind: "storage", syncStatus: result.session?.status === "completed" ? "COMPLETED_LOCAL"
          : result.session?.status === "interrupted" ? "INTERRUPTED" : "IN_PROGRESS" });
      storageFailures.delete(`outbox:${result.resultId}`); notify(); scheduleSync();
    })
      .catch((error) => reportResultStorageFailure(error, { source: `outbox:${result.resultId}`, ownerId,
        retry: async () => { await retryDurableStorage(); } }));
    return entry;
  }
  try {
    // Each record has its own key. Pending uploads are never truncated with the
    // display history, and tabs saving different attempts cannot overwrite it.
    localStorage.setItem(`${RESULT_OUTBOX_PREFIX}${result.resultId}`, JSON.stringify(entry));
    storageFailures.delete(`outbox:${result.resultId}`);
  } catch (error) {
    reportResultStorageFailure(error, { source: `outbox:${result.resultId}`, ownerId,
      retry: () => {
        queueGameResult(result, { ownerId, activeTabId: entry.activeTabId });
        recordTrainingStageProgress(result);
      } });
    throw error;
  }
  notify();
  if (!entry.activeTabId) scheduleSync();
  return entry;
}

export function heartbeatGameResult(entry) {
  if (entry && isDurableResultStorageEnabled()) void heartbeatDurableResult(entry).catch(() => {});
}

export function registerLiveAttempt(resultId) {
  liveAttempts.add(resultId);
  if (navigator.locks?.request) {
    const token = { active: true, release: null };
    attemptLocks.set(resultId, token);
    void navigator.locks.request(`ef-game-attempt:${resultId}`, async () => {
      if (token.active) await new Promise((resolve) => { token.release = resolve; });
    }).catch(() => { /* Heartbeat recovery remains available without Web Locks. */ });
  }
}

export function unregisterLiveAttempt(resultId) {
  liveAttempts.delete(resultId);
  const token = attemptLocks.get(resultId);
  if (token) { token.active = false; token.release?.(); attemptLocks.delete(resultId); }
}

export async function recoverInterruptedResults() {
  if (isDurableResultStorageEnabled()) {
    const durable = getDurableStorageState();
    if (durable.error || !durable.ready || durable.pendingWrites) return;
  }
  const tabId = getResultSyncTabId();
  let locks = null;
  try { if (navigator.locks?.query) locks = await navigator.locks.query(); }
  catch { /* Use the heartbeat fallback when lock inspection is unavailable. */ }
  const activeLocks = new Set([...(locks?.held || []), ...(locks?.pending || [])].map((lock) => lock.name));
  for (const entry of readResultOutbox()) {
    if (!entry.activeTabId || liveAttempts.has(entry.result.resultId)) continue;
    if (activeLocks.has(`ef-game-attempt:${entry.result.resultId}`)) continue;
    if (!locks && entry.activeTabId !== tabId && Date.now() - Date.parse(entry.updatedAt) < STALE_ATTEMPT_MS) continue;
    const result = entry.result;
    const finishedAt = entry.updatedAt;
    const queued = queueGameResult({
      ...result,
      session: { ...result.session, status: "interrupted", finishedAt },
      rawResult: { ...result.rawResult, status: "interrupted", finishedAt, completionReason: "browser_closed" },
    }, { ownerId: entry.ownerId });
    if (queued?.durable) await queued.durable;
  }
}

function markLocalResultSynced(resultId, syncState, syncStatus = "synced") {
  if (isDurableResultStorageEnabled()) return; // IDB acknowledgement is transactional.
  // Update mirrors only after the database acknowledges the write. Failure to
  // update a display cache must not invalidate a successful cloud upload.
  const failedCache = storageFailures.get(`cache:${resultId}`);
  if (failedCache) failedCache.syncUpdate = { syncState, syncStatus };
  [localStorage, sessionStorage].forEach((storage) => {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key?.startsWith(RESULT_OUTBOX_PREFIX) || key?.startsWith(MIRROR_CONFLICT_PREFIX)) continue;
      try {
        const value = JSON.parse(storage.getItem(key));
        const mark = (result) => result?.resultId === resultId
          ? { ...result, syncStatus, syncState, ...(result.rawResult ? { rawResult: { ...result.rawResult, syncStatus } } : {}) }
          : result;
        if (value?.resultId === resultId || (Array.isArray(value) && value.some((result) => result?.resultId === resultId))) {
          storage.setItem(key, JSON.stringify(Array.isArray(value) ? value.map(mark) : mark(value)));
        }
      } catch {
        // Non-JSON preferences and unavailable display caches need no update.
      }
    }
  });
}

async function uploadPendingResults({ respectBackoff = false } = {}) {
  const ownerId = accountId;
  if (!ownerId || navigator.onLine === false) return;
  if (isDurableResultStorageEnabled()) {
    try { await waitForDurableStorage(); } catch { return; }
  }
  const attempted = new Set();
  while (navigator.onLine !== false && accountId === ownerId) {
    const entry = readResultOutbox().find((candidate) =>
      !candidate.activeTabId && (candidate.ownerId === ownerId || (!isDurableResultStorageEnabled() && !candidate.ownerId)) && !attempted.has(candidate.revision)
        && canRetrySync(candidate, respectBackoff)
    );
    if (!entry) break;
    attempted.add(entry.revision);
    const started = Date.now();
    try {
      if (!entry.ownerId) {
        // An offline initial session may not have resolved an account yet.
        // Bind only after the server confirms this child's actual guardian.
        const patient = await getPatientById(entry.result.child?.childId);
        const latest = JSON.parse(localStorage.getItem(`${RESULT_OUTBOX_PREFIX}${entry.result.resultId}`) || "null");
        if (patient?.guardian_id === ownerId && accountId === ownerId && latest?.revision === entry.revision) {
          queueGameResult({ ...entry.result, rawResult: { ...entry.result.rawResult, syncOwnerId: ownerId } }, { ownerId });
        }
        continue;
      }
      if (isDurableResultStorageEnabled() && !await updateDurableResultSyncPhase(entry, "SYNCING")) continue;
      const saved = await saveGameResultToCloud(entry.result, { expectedOwnerId: ownerId });
      if (!saved && isDurableResultStorageEnabled()) throw Object.assign(new Error("Verified login is required"), { code: "SessionExpired" });
      // Only a verified hierarchy and acknowledged main result are a complete
      // upload. Legacy/partial acknowledgements must retain the durable source.
      if (saved?.id !== entry.result.resultId || saved.syncState?.gameResult !== "saved"
        || saved.syncState?.researchHierarchy !== "verified"
        || saved.syncState.expectedTrialCount !== entry.result.trials?.length
        || saved.syncState.verifiedTrialCount !== saved.syncState.expectedTrialCount) {
        if (isDurableResultStorageEnabled()) throw Object.assign(new Error("Cloud acknowledgement is incomplete"), { code: "DatabaseSyncFailed", syncState: saved?.syncState });
        continue;
      }
      if (isDurableResultStorageEnabled() && (saved.guardian_id !== ownerId
          || saved.patient_id !== (entry.result.child?.childId || entry.result.child?.id))) {
        throw Object.assign(new Error("Cloud acknowledgement ownership mismatch"), { code: "AccountIsolationError" });
      }
      if (accountId !== ownerId) break;
      // Retry the persisted decision even after reload or a display-cache failure.
      // If its outcome is unavailable, retain the full acquisition for retry.
      if (!isDurableResultStorageEnabled() && entry.recommendation) await completeActiveRecommendation(entry.result, entry.recommendation);
      if (isDurableResultStorageEnabled()) {
        if (accountId === ownerId && await acknowledgeDurableResult(entry, saved.syncState)) lastConfirmedAt = new Date().toISOString();
        recordReliabilityEvent({ attemptId: entry.result.resultId, resultId: entry.result.resultId, sessionId: entry.result.behavioral?.sessionId, game: entry.result.game?.gameId, mode: entry.result.session?.mode,
          stage: "raw.verified", syncStatus: "SYNCED", durationMs: Date.now() - started });
        notify(); continue;
      }
      const key = `${RESULT_OUTBOX_PREFIX}${entry.result.resultId}`;
      const latest = JSON.parse(localStorage.getItem(key) || "null");
      // A completion or a new checkpoint can arrive during an older upload.
      if (latest?.revision === entry.revision) {
        markLocalResultSynced(entry.result.resultId, saved.syncState);
        localStorage.removeItem(key);
        lastConfirmedAt = new Date().toISOString();
        notify();
      }
    } catch (error) {
      const retry = planSyncRetry(isSessionExpiredError(error) ? { ...error, code: "SessionExpired" } : error, entry);
      if (retry.failureKind === "runtime") recordRuntimeError(error, "runtime");
      const expired = retry.retryClass === "auth_required" || isSessionExpiredError(error);
      const code = expired ? "SessionExpired" : "DatabaseSyncFailed";
      recordReliabilityEvent({ attemptId: entry.result.resultId, resultId: entry.result.resultId, sessionId: entry.result.behavioral?.sessionId, game: entry.result.game?.gameId, mode: entry.result.session?.mode,
        stage: "raw.sync", error, kind: isSessionExpiredError(error) ? "auth" : "cloud", syncStatus: "SYNC_FAILED",
        durationMs: Date.now() - started, retryCount: retry.retryCount, failureCode: retry.lastErrorCode, queueLength: readResultOutbox().length });
      try { await persistSyncMetadata(entry, "SYNC_FAILED", code, retry); }
      catch (storageError) { reportResultStorageFailure(storageError, { source: "sync-metadata", ownerId }); }
      if (error.syncState) {
        if (isDurableResultStorageEnabled()) {
          const latest = readDurableOutbox().find((record) => record.result.resultId === entry.result.resultId);
          if (latest?.revision === entry.revision) await queueDurableResult({ ...latest, ...retry, syncPhase: "SYNC_FAILED", syncErrorCode: code,
            result: { ...latest.result, syncStatus: "pending", syncState: error.syncState } }, { background: true });
          continue;
        }
        const key = `${RESULT_OUTBOX_PREFIX}${entry.result.resultId}`;
        const latest = JSON.parse(localStorage.getItem(key) || "null");
        if (latest?.revision === entry.revision) {
          latest.result = { ...latest.result, syncStatus: "pending", syncState: error.syncState };
          localStorage.setItem(key, JSON.stringify(latest));
          markLocalResultSynced(entry.result.resultId, error.syncState, "pending");
          notify();
        }
      }
      // Leave failed records on disk. Other independent records can still sync.
    }
  }
}

async function syncPendingRecommendations({ respectBackoff = false } = {}) {
  if (!isDurableResultStorageEnabled() || !accountId || navigator.onLine === false) return;
  const ownerId = accountId;
  let jobs;
  try { jobs = await readRecommendationJobs(ownerId); }
  catch (error) {
    reportResultStorageFailure(error, { source: "recommendation-read", ownerId, retry: () => readRecommendationJobs(ownerId) });
    return;
  }
  recommendationPending = jobs.length;
  for (const job of jobs) {
    recommendationRetryAfter.set(job.id, { ...job, ownerId });
    if (accountId !== ownerId || navigator.onLine === false) break;
    if (!canRetrySync(job, respectBackoff)) continue;
    const started = Date.now();
    try {
      await completeActiveRecommendation(job.result, job.recommendation);
      if (accountId !== ownerId) break;
      if (await acknowledgeRecommendationJob(job)) recommendationPending -= 1;
      recommendationRetryAfter.delete(job.id);
    } catch (error) {
      const retry = planSyncRetry(isSessionExpiredError(error) ? { ...error, code: "SessionExpired" } : error, job);
      await updateRecommendationRetry(job, retry);
      recommendationRetryAfter.set(job.id, { ...retry, ownerId });
      recordReliabilityEvent({ attemptId: job.resultId, game: job.result.game?.gameId, mode: job.result.session?.mode,
        stage: "recommendation.sync", error, syncStatus: "SYNC_FAILED", durationMs: Date.now() - started, retryCount: retry.retryCount });
    }
  }
}

export function flushResultOutbox(options = {}) {
  if (worker) return worker;
  worker = Promise.resolve().then(async () => {
    if (navigator.locks?.request) {
      await navigator.locks.request("ef-game-result-upload", { ifAvailable: true }, async (lock) => {
        if (lock) { await uploadPendingResults(options); await syncPendingRecommendations(options); }
      });
    } else if (isDurableResultStorageEnabled()) {
      await withResultStoreLease(`upload:${accountId || "signed-out"}`, async () => { await uploadPendingResults(options); await syncPendingRecommendations(options); });
    } else {
      await uploadPendingResults(options);
    }
  }).catch((error) => {
    recordReliabilityEvent({ stage: "worker", error, syncStatus: "SYNC_FAILED" });
    // Individual raw uploads and local storage errors are classified at their source.
  }).finally(async () => {
    worker = null;
    // A verified upload releases its outbox space. Retry failed writes while
    // that space is available, retaining every unsent source on failure.
    if (currentStorageFailures().length) await retryResultStorage({ automatic: true });
    scheduleNextRetry();
    notify();
  });
  notify();
  return worker;
}

function scheduleSync() {
  // Supabase auth callbacks must return before starting another auth operation.
  if (syncScheduled !== null) return;
  syncScheduled = window.setTimeout(() => { syncScheduled = null; void flushResultOutbox({ respectBackoff: true }); }, 0);
}
function scheduleNextRetry() {
  window.clearTimeout(retryTimer);
  const plans = [...readResultOutbox(), ...recommendationRetryAfter.values()].filter(entry => entry.ownerId === accountId
    && entry.retryClass === "retryable_failed" && entry.nextRetryAt);
  if (plans.length && navigator.onLine !== false) retryTimer = window.setTimeout(scheduleSync,
    Math.min(2147483647, Math.max(1000, Math.min(...plans.map(entry => entry.nextRetryAt)) - Date.now())));
}

// Explicit parent action only. Retains payloads, IDs and Retry-After deadlines.
export async function retryPendingResults({ authOnly = false } = {}) {
  const ownerId = accountId;
  for (const entry of readResultOutbox()) {
    if (entry.ownerId !== ownerId || entry.activeTabId || (authOnly && entry.retryClass !== "auth_required")) continue;
    await persistSyncMetadata(entry, "PENDING_SYNC", null, { retryClass: null, retryCount: 0, nextRetryAt: entry.serverRetryAt || null });
  }
  if (isDurableResultStorageEnabled() && ownerId) {
    for (const job of await readRecommendationJobs(ownerId)) {
      if (!authOnly || job.retryClass === "auth_required") await updateRecommendationRetry(job, { retryClass: null, retryCount: 0, nextRetryAt: job.serverRetryAt || null });
    }
  }
  notify();
  if (authOnly) { scheduleSync(); return getResultSyncState(); }
  await flushResultOutbox({ respectBackoff: true }); return getResultSyncState();
}

export function startResultSync() {
  let legacyRefresh;
  const recoverAndSync = (event) => {
    if (isDurableResultStorageEnabled() && getDurableStorageState().migrating) return;
    void retryResultStorage({ automatic: true }).then(async () => {
      // A real offline -> online transition starts a new bounded recovery batch.
      // Focus, visibility and periodic checks never reset an exhausted budget.
      if (event?.type === "online") for (const entry of readResultOutbox()) {
        if (entry.ownerId === accountId && entry.retryClass === "retry_exhausted") {
          await persistSyncMetadata(entry, "PENDING_SYNC", null, { retryClass: null, retryCount: 0, nextRetryAt: entry.serverRetryAt || null });
        }
      }
      await recoverInterruptedResults();
    }).then(() => {
      storageFailures.delete("recovery");
    }).catch((error) => { reportResultStorageFailure(error, { source: "recovery", retry: recoverInterruptedResults }); }).finally(() => {
      notify(); scheduleSync();
    });
  };
  const visible = () => { if (document.visibilityState === "visible") recoverAndSync(); };
  const storageChanged = (event) => {
    if (isDurableResultStorageEnabled() && event.newValue !== null && event.key && isEFStorageKey(event.key)) {
      window.clearTimeout(legacyRefresh);
      legacyRefresh = window.setTimeout(() => { void migrateLegacyResultStorage().then(refreshResultStorageView)
        .catch((error) => reportResultStorageFailure(error, { source: "migration", retry: migrateLegacyResultStorage })); }, 50);
      return;
    }
    if (event.key?.startsWith(RESULT_OUTBOX_PREFIX)) { notify(); scheduleSync(); }
  };
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    observeVerifiedAuth(_event, session);
    const nextOwnerId = session?.user?.id || null;
    if (isDurableResultStorageEnabled()) {
      if (accountId === nextOwnerId && isResultStorageReady(nextOwnerId)) {
        if (["TOKEN_REFRESHED", "SIGNED_IN"].includes(_event)) window.setTimeout(() => {
          void retryPendingResults({ authOnly: true }).catch(() => notify());
        }, 0);
        return;
      }
      accountId = nextOwnerId;
      recommendationPending = 0;
      lastConfirmedAt = null;
      void switchDurableResultOwner(nextOwnerId).then(() => {
        if (accountId !== nextOwnerId || !isResultStorageReady(nextOwnerId)) return;
        storageFailures.delete("mirrors"); notify(); recoverAndSync();
      }).catch(() => { notify(); });
      notify(); return;
    }
    const previousOwnerId = accountId;
    accountId = nextOwnerId;
    if (previousOwnerId !== nextOwnerId) lastConfirmedAt = null;
    try { measureSync("sync.mirror-switch", () => switchResultMirrors(nextOwnerId)); storageFailures.delete("mirrors"); }
    catch (error) { reportResultStorageFailure(error, { source: "mirrors", retry: () => switchResultMirrors(accountId) }); }
    notify();
    if (previousOwnerId === nextOwnerId && ["TOKEN_REFRESHED", "SIGNED_IN"].includes(_event)) {
      window.setTimeout(() => { void retryPendingResults({ authOnly: true }).catch(() => notify()); }, 0);
    }
    scheduleSync();
  });
  window.addEventListener("online", recoverAndSync);
  window.addEventListener("offline", notify);
  window.addEventListener("focus", recoverAndSync);
  window.addEventListener("storage", storageChanged);
  const durableChanged = () => { notify(); };
  window.addEventListener(RESULT_STORAGE_EVENT, durableChanged);
  document.addEventListener("visibilitychange", visible);
  const timer = window.setInterval(recoverAndSync, RETRY_MS);
  recoverAndSync();
  return () => {
    data?.subscription?.unsubscribe();
    window.clearInterval(timer);
    window.clearTimeout(legacyRefresh);
    window.clearTimeout(retryTimer);
    if (syncScheduled !== null) { window.clearTimeout(syncScheduled); syncScheduled = null; }
    window.removeEventListener("online", recoverAndSync);
    window.removeEventListener("offline", notify);
    window.removeEventListener("focus", recoverAndSync);
    window.removeEventListener("storage", storageChanged);
    window.removeEventListener(RESULT_STORAGE_EVENT, durableChanged);
    document.removeEventListener("visibilitychange", visible);
  };
}
