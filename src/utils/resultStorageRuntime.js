import { acknowledgeResultEntry, commitResultRows, openResultDatabase, payloadFor, persistResultEntry,
  probeResultDatabase, readResultRows, recordKey, removeResultMirror, resultMetadata, withResultStoreLease,
  heartbeatResultEntry, updateResultEntrySyncPhase, applyResultMirrorActionOnce, readLastResultConfirmation } from "./resultStore";
import { getResultAcquisition } from "./resultIdentity";
import { recordReliabilityEvent } from "./reliabilityDiagnostics";

export const RESULT_STORAGE_EVENT = "ef-game-result-storage";
const OWNER_KEY = "efGameResultMirrorOwner";
const VERSION_KEY = "efGameResultMirrorVersion";
const ARCHIVE = "efGameResultMirrorArchive:";
const CONFLICT = "efGameResultMirrorConflict:";
const CHILD_STATE_KEYS = new Set(["lbTrainingHistory", "lbTrainingAdaptiveState", "ariTrainingDifficulty", "ariSelectedTrainingLevel",
  "pm_result_source_mode", "currentTestFlow", "currentTestFlowActiveChildId", "hatStickerCollection", "hatRewardScheduler",
  "restRecords", "ef_temporary_test_unlock", "selectedTrainingLevel", "trainingDifficulty", "trainingSettings", "efGameTrainingSettings"]);
// Production never falls through to the old synchronous Web Storage backend.
// Unbootstrapped component/unit fixtures retain their legacy synchronous API.
let enabled = process.env.NODE_ENV === "production", ownerId = null, ready = false, generation = 0, initialized = false;
let channel, drain, switching, lastError = null;
let retryFailures = 0, nextRetryAt = 0;
const views = { localStorage: new Map(), sessionStorage: new Map() };
const viewScopes = { localStorage: new Map(), sessionStorage: new Map() };
let outbox = [];
let lastConfirmedAt = null;
const jobs = [];
let tabId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "unavailable";
let tabReady;
function ensureResultTab() {
  if (tabReady) return tabReady;
  tabReady = (async () => {
    let candidate = tabId;
    try { candidate = window.sessionStorage.getItem("efGameResultSyncTab") || candidate; } catch { /* The IDB guard reports denied storage separately. */ }
    const remember = () => { try { window.sessionStorage.setItem("efGameResultSyncTab", tabId); } catch { /* No raw data depends on this small index. */ } };
    if (!navigator.locks?.request) { tabId = crypto.randomUUID(); remember(); return; }
    const reserve = (id) => new Promise((resolve, reject) => {
      void navigator.locks.request(`ef-game:tab:${id}`, { ifAvailable: true }, async (lock) => {
        if (!lock) { resolve(false); return; }
        tabId = id; remember();
        let release;
        const held = new Promise((done) => { release = done; });
        window.addEventListener("pagehide", (event) => { if (!event.persisted) release(); }, { once: true });
        resolve(true); await held;
      }).catch(reject);
    });
    if (!await reserve(candidate) && !await reserve(crypto.randomUUID())) throw Object.assign(new Error("Unable to isolate browser tab"), { code: "AccountIsolationError" });
  })();
  return tabReady;
}
const parse = (value) => { try { return JSON.parse(value); } catch { return null; } };
const migrationOrder = (timestamp, fallback) => {
  const time = Date.parse(timestamp);
  return Number.isFinite(time) ? { updatedAt: new Date(time).toISOString(), keepNewest: true }
    : { updatedAt: fallback, keepNewest: true, onlyIfAbsent: true };
};
const emit = () => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(RESULT_STORAGE_EVENT)); };
export const isDurableResultStorageEnabled = () => enabled;
export const getDurableResultStorageOwner = () => ownerId;
export const isResultStorageReady = (owner) => enabled && ready && owner === ownerId;
export const isLegacyResultKey = (key) => key === "efGameResults"
  || /^result:(?:[^:]+:)?(?:SRT|PM|CBT|ARI|LB|DCCS):(?:test|training)$/.test(key)
  || /^(?:latest|last)?(?:ari|cbt|dccs|lb|pm|srt|pictureMemory)(?:Test|Training)?Result(?:_|$|Mode|Version)/i.test(key)
  || /^(?:DCCS|LB)_(?:(?:TEST|TRAINING)_)?RESULT$/.test(key)
  || /^ef_(?:game_)?(?:ari|cbt|dccs|lb|pm|srt)_/i.test(key)
  || /^ef_test_(?:ari|cbt|dccs|lb|pm|srt)_completed(?:_|$)/i.test(key);
export const isOwnedGameStorageKey = (key) => isLegacyResultKey(key) || CHILD_STATE_KEYS.has(key) || key === "ef_recommendation_diagnostics"
  || /^(?:current|selected)(?:Child|Patient)(?:Id)?$/.test(key)
  || /^(?:activeChild|childId|patientId|patients|childrenProfiles|ef_active_patient(?:_id|_version)?)$/.test(key)
  || /^(?:ef_game_|ef_training_|ef_economy_|ef_achievement|ef_sticker|ef_hat_|ef_current_test_flow|ef_latest_results|ef_ai_recommendation)/.test(key)
  || /^(?:childGameCache|childStickerCollection|hatRewardScheduler|avatar_room_layout|furniture_layout)_/.test(key)
  || /^ef_test_/.test(key);
export const isEFStorageKey = (key) => isOwnedGameStorageKey(key)
  || /^(?:efGameResult|ef-game:|efGameStorage)/.test(key);
const isSelectionKey = (key) => /^(?:(?:current|selected)(?:Child|Patient)(?:Id)?|activeChild|childId|patientId|ef_active_patient(?:_id|_version)?)$/.test(key);
const isChildGameKey = (key) => key !== "efGameResults" && (CHILD_STATE_KEYS.has(key) || isLegacyResultKey(key) || /^ef_game_|^ef_test_|^ef_(?:ari|cbt|dccs|lb|pm|srt)_/i.test(key));
// Generic old keys can collide with other Pages projects. Keep their native
// source even after a verified copy; only clearly EF-scoped sources are moved.
const canReleaseLegacySource = (key, original, archived) => archived || isLegacyResultKey(original)
  || /^efGameResultOutbox:|^ef_(?:game_|test_|training_|economy_|achievement|sticker|hat_)/.test(key)
  || /^(?:childGameCache_|lbTrainingHistory$|lbTrainingAdaptiveState$)/.test(key);
const areaFor = (area, key) => area === "sessionStorage" || isSelectionKey(key) ? area + ":" + tabId : area;
const activeChildId = () => {
  const child = parse(views.localStorage.get("currentChild") || views.localStorage.get("ef_active_patient") || "null");
  return child?.childId || child?.id || views.localStorage.get("currentChildId") || null;
};

export function classifyStorageError(error, area = "indexedDB", stage = "unknown") {
  const quota = error?.name === "QuotaExceededError" || error?.name === "NS_ERROR_DOM_QUOTA_REACHED";
  const code = error?.code && typeof error.code === "string" ? error.code
    : quota ? ({ localStorage: "LocalStorageQuotaExceeded", sessionStorage: "SessionStorageQuotaExceeded", indexedDB: "IndexedDBQuotaExceeded" }[area])
      : error?.name === "SecurityError" || error?.name === "NotAllowedError" ? "StoragePermissionDenied" : "UnknownStorageError";
  return { code, area, stage, at: new Date().toISOString() };
}
export function enableDurableResultStorage() {
  enabled = true;
  if (!channel && typeof BroadcastChannel !== "undefined") {
    try {
      channel = new BroadcastChannel("ef-game:results:v1");
      channel.onmessage = () => { if (ready) void refreshResultStorageView().catch((error) => recordFailure(error, "refresh")); };
    } catch { /* Notifications are optional; the actual IDB probe reports storage policy failures. */ }
  }
}
function recordFailure(error, stage, area) {
  lastError = classifyStorageError(error, area, stage);
  recordReliabilityEvent({ error, stage, kind: "storage", syncStatus: "STORAGE_FAILED", retryCount: retryFailures });
  retryFailures += 1;
  nextRetryAt = Date.now() + Math.min(300000, 30000 * (2 ** Math.min(retryFailures - 1, 4)));
  emit();
}
export function getDurableStorageState() {
  return { enabled, initialized, ready, migrating: Boolean(switching), pendingWrites: jobs.length,
    finalSavesPending: jobs.some((job) => job.final), error: lastError, nextRetryAt, lastConfirmedAt };
}
async function runJobs() {
  let refresh = false;
  while (jobs.length) {
    const job = jobs[0];
    try {
      const outcome = await job.run();
      refresh ||= job.refresh;
      jobs.shift();
      job.resolve(outcome);
      lastError = null;
      retryFailures = 0; nextRetryAt = 0;
      channel?.postMessage({ changed: true });
    } catch (error) {
      recordFailure(error, job.stage);
      job.reject(error);
      // Retain the exact operation for an explicit/online bounded retry. Never
      // commit progress scheduled after an acquisition whose write has failed.
      break;
    }
  }
  if (!jobs.length && refresh) {
    try { await refreshResultStorageView(); } catch (error) { recordFailure(error, "refresh"); }
  }
  emit();
}
function enqueue(run, { stage = "write", final = false, refresh = true } = {}) {
  const promise = new Promise((resolve, reject) => jobs.push({ run, stage, final, refresh, resolve, reject }));
  // Legacy synchronous readers use the view, but durability is never inferred
  // from it: acquisition callers receive this promise and the UI is gated.
  void promise.catch(() => {});
  kickJobs();
  emit();
  return promise;
}
function kickJobs() {
  if (!drain && !lastError && jobs.length) drain = runJobs().finally(() => { drain = null; kickJobs(); });
}
export async function retryDurableStorage({ automatic = false } = {}) {
  if (!enabled) return;
  if (automatic && Date.now() < nextRetryAt) return;
  if (drain) await drain;
  if (jobs.length) { lastError = null; kickJobs(); while (drain) await drain; }
  else { await probeResultDatabase(); lastError = null; }
  emit();
  if (lastError) throw Object.assign(new Error("Durable result write is still unavailable"), { code: lastError.code });
}
export async function waitForDurableStorage() {
  while (drain) await drain;
  if (lastError || jobs.length) throw Object.assign(new Error("Result transaction has not completed"), { code: lastError?.code || "AccountMigrationIncomplete" });
}
export const afterDurableResultSave = (run) => enqueue(run, { stage: "completion", final: true });
export async function applyDurableResultMirrorAction(options) {
  const result = await applyResultMirrorActionOnce(options);
  if (options.ownerId === ownerId) {
    views.localStorage.set(options.key, JSON.stringify(result.value));
    viewScopes.localStorage.set(options.key, null);
  }
  return result;
}
export async function refreshResultStorageView() {
  const currentOwner = ownerId, ticket = generation;
  if (!currentOwner) { outbox = []; lastConfirmedAt = null; return; }
  const [mirrors, records, history, confirmed] = await Promise.all([readResultRows("mirrors", currentOwner), readResultRows("outbox", currentOwner), readResultRows("history", currentOwner), readLastResultConfirmation(currentOwner)]);
  if (ticket !== generation || currentOwner !== ownerId) return;
  // Pending writes own the live view until their transaction has finished.
  if (!jobs.length) {
    Object.values(views).forEach((view) => view.clear());
    Object.values(viewScopes).forEach((view) => view.clear());
    const selected = mirrors.find((row) => row.area === "localStorage" && row.key === "currentChild" && row.tabId === tabId);
    const child = selected && parse(selected.value);
    const childId = child?.childId || child?.id || null;
    mirrors.filter((row) => ((row.area === "localStorage" && !isSelectionKey(row.key)) || row.tabId === tabId)
        && (!isChildGameKey(row.key) || row.scopeChildId === childId))
      .forEach((row) => { views[row.area]?.set(row.key, row.value); viewScopes[row.area]?.set(row.key, row.scopeChildId); });
    views.localStorage.set("efGameResults", JSON.stringify(history.map((row) => JSON.parse(row.value))
      .sort((a, b) => Date.parse(b.createdAt || b.session?.finishedAt || 0) - Date.parse(a.createdAt || a.session?.finishedAt || 0)).slice(0, 200)));
  }
  outbox = records.map(({ value, ...metadata }) => ({ ...metadata, result: JSON.parse(value) }));
  lastConfirmedAt = confirmed;
  emit();
}
export const readDurableOutbox = () => ready && ownerId ? outbox.filter((entry) => entry.ownerId === ownerId) : [];
export const heartbeatDurableResult = (entry) => enqueue(() => heartbeatResultEntry(entry), { stage: "heartbeat", refresh: false });
export async function updateDurableResultSyncPhase(entry, phase, errorCode = null, retry = {}) {
  try {
    const updated = await updateResultEntrySyncPhase(entry, phase, errorCode, retry);
    if (updated && ownerId === entry.ownerId) {
      outbox = outbox.map(row => row.revision === entry.revision && row.result.resultId === entry.result.resultId
        ? { ...row, syncPhase: phase, syncErrorCode: errorCode, ...retry } : row);
      emit(); channel?.postMessage({ changed: true });
    }
    return updated;
  }
  catch (error) { recordFailure(error, "sync-metadata"); throw error; }
}
export function queueDurableResult(entry, { background = false } = {}) {
  const acquisition = getResultAcquisition(entry.result.resultId);
  const captured = acquisition?.ownerId === entry.ownerId
    && (acquisition.child?.childId || acquisition.child?.id) === entry.result.child?.childId;
  if (entry.ownerId !== ownerId && !captured) throw Object.assign(new Error("Acquisition belongs to a different account"), { code: "AccountIsolationError" });
  return enqueue(async () => { const outcome = await persistResultEntry(entry); await refreshResultStorageView(); return outcome; },
    { stage: "outbox", final: !background && entry.result.session?.status === "completed" });
}
export async function acknowledgeDurableResult(entry, syncState) {
  if (entry.ownerId !== ownerId) return false;
  const removed = await acknowledgeResultEntry(entry, syncState);
  await refreshResultStorageView();
  channel?.postMessage({ changed: true });
  return removed;
}
export const probeDurableResultStorage = () => probeResultDatabase().catch((error) => { recordFailure(error, "capacity"); throw error; });
export async function snapshotOwnedChildCache(childId, keys) {
  const capturedOwner = ownerId;
  if (!ready || !capturedOwner) throw Object.assign(new Error("Account storage not ready"), { code: "AccountIsolationError" });
  await waitForDurableStorage();
  const rows = keys.filter((key) => views.localStorage.has(key)).map((key) => ({ store: "mirrors",
    record: { ...resultMetadata({}, capturedOwner), id: recordKey(capturedOwner, "childCache", childId, key),
      childId, area: "childCache", cacheArea: "localStorage", key }, value: views.localStorage.get(key) }));
  await commitResultRows(rows); // References reuse the existing immutable payload.
  if (capturedOwner !== ownerId) throw Object.assign(new Error("Account changed"), { code: "AccountIsolationError" });
}
export async function restoreOwnedChildCache(childId) {
  const capturedOwner = ownerId;
  await waitForDurableStorage();
  const rows = await readResultRows("mirrors", capturedOwner);
  if (capturedOwner !== ownerId) throw Object.assign(new Error("Account changed"), { code: "AccountIsolationError" });
  for (const row of rows.filter((row) => row.area === "childCache" && row.childId === childId)) ownedGameStorage(row.cacheArea).setItem(row.key, row.value);
  await waitForDurableStorage();
}

function legacyOwner(value, fallback, original, version) {
  const parsed = parse(value), values = Array.isArray(parsed) ? parsed : [parsed];
  const owners = values.map((item) => item?.ownerId || item?.syncOwnerId || item?.rawResult?.syncOwnerId || item?.guardian_id);
  if (owners.length && owners.every((id) => typeof id === "string" && id === owners[0])) return owners[0];
  if (owners.some(Boolean)) return null; // Mixed/partial ownership is not proof.
  // The old v2 marker covered only these original aliases. It never covered
  // every ef_* key; do not assign previously unscoped data to a signed-in user.
  return fallback && version === "2" && (original === "efGameResults" || /^result:/.test(original)
    || /^(ari|cbt|dccs|lb|pm|srt)(Test|Training)Result$/.test(original)) ? fallback : null;
}
export async function migrateLegacyResultStorage() {
  const migrate = async () => {
    for (const area of ["localStorage", "sessionStorage"]) {
      let storage;
      try { storage = window[area]; } catch (error) { recordFailure(error, "migration-read", area); throw error; }
      const previousOwner = storage.getItem(OWNER_KEY), version = storage.getItem(VERSION_KEY);
      const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(Boolean);
      for (const key of keys) {
        if (!isOwnedGameStorageKey(key) && !key.startsWith(ARCHIVE) && !key.startsWith(CONFLICT) && !key.startsWith("efGameResultOutbox:")) continue;
        const value = storage.getItem(key);
        if (value === null) continue;
        let original = key, recordOwner = previousOwner, conflict = key.startsWith(CONFLICT);
        const archived = key.startsWith(ARCHIVE) || conflict;
        if (archived) {
          const suffix = key.slice((conflict ? CONFLICT : ARCHIVE).length), colon = suffix.indexOf(":");
          recordOwner = suffix.slice(0, colon); if (recordOwner === "unassigned") recordOwner = null;
          try { original = decodeURIComponent(suffix.slice(colon + 1).split(":")[0]); } catch { original = key; conflict = true; }
          const explicitOwner = legacyOwner(value, null, original, version);
          const source = parse(value), sources = Array.isArray(source) ? source : [source];
          const hasOwnership = sources.some((item) => item?.ownerId || item?.syncOwnerId || item?.rawResult?.syncOwnerId || item?.guardian_id);
          if (hasOwnership && (!explicitOwner || explicitOwner !== recordOwner)) { recordOwner = null; conflict = true; }
        } else recordOwner = legacyOwner(value, previousOwner, original, version);
        if (key.startsWith("efGameResultOutbox:")) {
          const entry = parse(value), explicitOwner = legacyOwner(JSON.stringify(entry?.result || null), null, original, version);
          recordOwner = typeof entry?.ownerId === "string" ? entry.ownerId : null;
          if (explicitOwner && explicitOwner !== recordOwner) { recordOwner = null; conflict = true; }
        }
        const parsed = parse(value), payload = await payloadFor(value);
        const id = recordKey(area, key, payload.id);
        const metadata = { ...resultMetadata(parsed || {}, recordOwner), id, area, key: original,
          sourceType: conflict ? "conflict" : "legacy", parseable: parsed !== null, sourceDigest: payload.id };
        const rows = [{ store: "recovery", record: metadata, value },
          { store: "migration", record: { ...metadata, status: "copied", trialCount: countTrials(parsed) }, value }];
        if (recordOwner && !conflict && parsed !== null && !key.startsWith("efGameResultOutbox:")) {
          const scopeChildId = isChildGameKey(original) ? metadata.childId : null;
          rows.push({ store: "mirrors", record: { ...metadata,
            id: recordKey(recordOwner, areaFor(area, original), original, scopeChildId),
            tabId: area === "sessionStorage" || isSelectionKey(original) ? tabId : null, scopeChildId, keepNewest: true,
            ...migrationOrder(parsed.createdAt || parsed.finishedAt || parsed.generatedAt, metadata.updatedAt) }, value });
          if (original === "efGameResults" && Array.isArray(parsed)) parsed.filter((item) => item?.resultId).forEach((item) => {
            const record = { ...resultMetadata(item, recordOwner), id: recordKey(recordOwner, item.resultId),
              ...migrationOrder(item.createdAt || item.session?.finishedAt, metadata.updatedAt),
              completionStatus: item.session?.status, revision: "legacy:" + payload.id, activeTabId: null };
            rows.push({ store: "history", record, value: item });
            const verified = item.syncState?.gameResult === "saved" && item.syncState?.researchHierarchy === "verified"
              && item.syncState?.verifiedTrialCount === item.trials?.length && item.syncState?.expectedTrialCount === item.trials?.length;
            if (!verified && item.child?.childId && item.game?.gameId && Array.isArray(item.trials)) {
              for (const store of ["outbox", "pending"]) rows.push({ store, record, value: item });
            }
          });
        }
        if (key.startsWith("efGameResultOutbox:") && parsed?.result?.resultId && !conflict) {
          const entry = { ...parsed, ownerId: recordOwner };
          const record = { ...resultMetadata(entry.result, recordOwner), id: recordKey(recordOwner, entry.result.resultId),
            activeTabId: entry.activeTabId || null, revision: entry.revision, recommendation: entry.recommendation || null,
            ...migrationOrder(entry.updatedAt, metadata.updatedAt), completionStatus: entry.result.session?.status };
          rows.push({ store: "outbox", record, value: entry.result });
          rows.push({ store: "pending", record, value: entry.result });
        }
        await commitResultRows(rows);
        const verified = (await readResultRows("recovery", undefined)).find((row) => row.id === id);
        if (verified?.value !== value || countTrials(parse(verified.value)) !== countTrials(parsed)) throw new Error("Legacy Trial verification failed");
        await commitResultRows([{ store: "migration", record: { ...metadata, status: "verified", trialCount: countTrials(parsed) }, value }]);
        // Unknown owners, damaged values and conflicts are retained both at the
        // original source and in recovery. Removal is a compare-after-commit.
        if (recordOwner && parsed !== null && !conflict && canReleaseLegacySource(key, original, archived) && storage.getItem(key) === value
            && storage.getItem(OWNER_KEY) === previousOwner) storage.removeItem(key);
      }
    }
  };
  if (navigator.locks?.request) return navigator.locks.request("ef-game:result-migration:v1", migrate);
  // Immutable digest keys plus IDB readwrite transactions serialize duplicate
  // imports where Web Locks are unavailable; source comparison is still required.
  return withResultStoreLease("migration", migrate);
}
function countTrials(value) {
  if (!value || typeof value !== "object") return 0;
  if (Array.isArray(value)) return value.reduce((sum, item) => sum + countTrials(item), 0);
  if (Array.isArray(value.trials)) return value.trials.length;
  return value.result ? countTrials(value.result) : 0;
}
export function switchDurableResultOwner(nextOwner) {
  nextOwner = nextOwner || null;
  if (nextOwner === ownerId && (switching || ready)) return switching || Promise.resolve();
  ++generation; const ticket = generation;
  ownerId = nextOwner || null; ready = false; lastConfirmedAt = null;
  Object.values(views).forEach((view) => view.clear()); Object.values(viewScopes).forEach((view) => view.clear()); outbox = []; emit();
  const operation = async () => {
    await ensureResultTab();
    await openResultDatabase();
    await migrateLegacyResultStorage();
    if (ticket !== generation) return;
    await refreshResultStorageView();
    if (ticket !== generation) return;
    ready = true; initialized = true; if (!jobs.length) lastError = null; emit();
  };
  switching = (switching || Promise.resolve()).catch(() => {}).then(operation)
    .catch((error) => { if (ticket === generation) recordFailure(error, "account-migration"); throw error; })
    .finally(() => { if (ticket === generation) { switching = null; emit(); } });
  return switching;
}
export function ownedGameStorage(area) {
  const native = () => window[area];
  const keys = () => [...views[area].keys()];
  return {
    get length() { return keys().length; }, key: (index) => keys()[index] ?? null,
    getItem(key) {
      key = String(key);
      if (!isOwnedGameStorageKey(key)) return native().getItem(key);
      if (!ready || (isChildGameKey(key) && (!viewScopes[area].get(key) || viewScopes[area].get(key) !== activeChildId()))) return null;
      return views[area].get(key) ?? null;
    },
    setItem(key, value) {
      key = String(key); value = String(value);
      if (!isOwnedGameStorageKey(key)) { native().setItem(key, value); return; }
      if (!ready || !ownerId) throw Object.assign(new Error("Account storage is not ready"), { code: "AccountIsolationError" });
      const capturedOwner = ownerId, parsed = parse(value), explicit = parsed?.syncOwnerId || parsed?.rawResult?.syncOwnerId || parsed?.guardian_id;
      if (explicit && explicit !== capturedOwner) throw Object.assign(new Error("Result owner does not match active account"), { code: "AccountIsolationError" });
      const scopeChildId = isChildGameKey(key) ? resultMetadata(parsed || {}).childId || activeChildId() : null;
      if (!isChildGameKey(key) || scopeChildId === activeChildId()) { views[area].set(key, value); viewScopes[area].set(key, scopeChildId); }
      if (key === "efGameResults" && Array.isArray(parsed)) {
        enqueue(() => commitResultRows(parsed.filter((item) => item?.resultId).map((item) => ({ store: "history",
          record: { ...resultMetadata(item, capturedOwner), id: recordKey(capturedOwner, item.resultId),
            updatedAt: item.createdAt || item.session?.finishedAt || new Date().toISOString(), completionStatus: item.session?.status, keepNewest: true }, value: item }))), { stage: "history" });
        return;
      }
      const record = { ...resultMetadata(parsed || {}, capturedOwner), id: recordKey(capturedOwner, areaFor(area, key), key, scopeChildId),
        area, key, scopeChildId, tabId: area === "sessionStorage" || isSelectionKey(key) ? tabId : null,
        updatedAt: parsed?.createdAt || parsed?.finishedAt || parsed?.generatedAt || new Date().toISOString(), keepNewest: true };
      enqueue(() => commitResultRows([{ store: "mirrors", record, value }]), { stage: "mirror-write" });
    },
    removeItem(key) {
      key = String(key);
      if (!isOwnedGameStorageKey(key)) { native().removeItem(key); return; }
      if (!ready || !ownerId) return;
      const capturedOwner = ownerId;
      views[area].delete(key);
      viewScopes[area].delete(key);
      const scopeChildId = isChildGameKey(key) ? activeChildId() : null;
      enqueue(() => removeResultMirror(capturedOwner, areaFor(area, key), key, scopeChildId), { stage: "mirror-remove" });
    },
  };
}
