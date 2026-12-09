// EF-Game owns this database. No native Web Storage, auth tokens or other apps
// are read here. Payloads are immutable and shared by reference, not truncated.
export const RESULT_DATABASE = "ef-game:results:v1";
export const RESULT_SCHEMA_VERSION = 1;
export const RESULT_STORES = ["outbox", "pending", "interrupted", "history", "recovery", "migration", "mirrors", "payloads", "metadata", "displayCache"];
let connection;
const request = (operation) => new Promise((resolve, reject) => {
  operation.onsuccess = () => resolve(operation.result);
  operation.onerror = () => reject(operation.error);
});
export const recordKey = (...parts) => JSON.stringify(parts);
export function openResultDatabase() {
  if (!connection) connection = new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new DOMException("IndexedDB unavailable", "SecurityError")); return; }
    const operation = window.indexedDB.open(RESULT_DATABASE, RESULT_SCHEMA_VERSION);
    operation.onupgradeneeded = () => {
      const database = operation.result;
      RESULT_STORES.forEach((name) => {
        if (database.objectStoreNames.contains(name)) return;
        const store = database.createObjectStore(name, { keyPath: "id" });
        if (name !== "payloads") ["ownerId", "childId", "resultId", "syncStatus"].forEach((key) => store.createIndex(key, key));
      });
    };
    operation.onerror = () => reject(operation.error);
    operation.onblocked = () => reject(Object.assign(new Error("Database upgrade blocked by another tab"), { code: "MigrationInterrupted" }));
    operation.onsuccess = () => {
      const database = operation.result;
      database.onversionchange = () => { database.close(); connection = null; };
      resolve(database);
    };
  }).catch((error) => { connection = null; throw error; });
  return connection;
}
async function transaction(names, mode, run) {
  const database = await openResultDatabase();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(names, mode);
    let value, failure;
    tx.oncomplete = () => resolve(value);
    tx.onabort = () => reject(failure || tx.error || new Error("IndexedDB transaction aborted"));
    tx.onerror = () => { /* onabort is the authoritative transaction outcome. */ };
    Promise.resolve().then(() => run(tx)).then((result) => { value = result; }).catch((error) => {
      failure = error;
      try { tx.abort(); } catch { reject(error); }
    });
  });
}
export async function payloadFor(value) {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return { id: Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join(""), text, bytes: bytes.byteLength };
}
export function resultMetadata(result = {}, ownerId = null) {
  const raw = result.rawResult || result;
  return { ownerId, childId: result.child?.childId || raw.childId || raw.patientId || null,
    resultId: result.resultId || raw.resultId || null, gameResultId: result.resultId || raw.resultId || null,
    sessionId: result.behavioral?.sessionId || raw.behavioral?.sessionId || raw.sessionId || null,
    syncStatus: result.syncStatus || raw.syncStatus || "unverified", schemaVersion: RESULT_SCHEMA_VERSION,
    updatedAt: new Date().toISOString() };
}
function acquisitionBytes(result) {
  const raw = { ...result.rawResult };
  for (const key of ["syncStatus", "syncState", "achievementEligibility"]) delete raw[key];
  return JSON.stringify([result.resultId, result.child, result.game?.gameId, result.session, result.trials, result.behavioral, raw], (_, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);
}
function immutableTrialBytes(result) {
  const raw = result.rawResult || {};
  const keys = ["trials", "trialLogs", "records", "logs", "history", "rounds", "behaviorRecords", "promptEvents", "earlyClickEvents", "stageRecords", "selectionLogs", "currentTrial"];
  return acquisitionBytes({ ...result, child: { childId: result.child?.childId || result.child?.id },
    rawResult: { syncOwnerId: raw.syncOwnerId, childId: raw.childId, ...Object.fromEntries(keys.filter(key => raw[key] !== undefined).map(key => [key, raw[key]])) } });
}
export async function commitResultRows(rows) {
  const prepared = await Promise.all(rows.map(async (row) => ({ ...row, payload: await payloadFor(row.value) })));
  const acquisitionStores = new Set(["outbox", "pending", "interrupted", "history"]);
  const guarded = rows.some(row => acquisitionStores.has(row.store) && row.record.completionStatus);
  const names = [...new Set(["payloads", ...rows.map(row => row.store), ...(guarded ? ["history", "recovery"] : [])])];
  const committed = [], conflicts = [];
  await transaction(names, "readwrite", async (tx) => {
    const payloads = tx.objectStore("payloads");
    for (const row of prepared) {
      const target = tx.objectStore(row.store);
      const existing = await request(target.get(row.record.id));
      if (guarded && acquisitionStores.has(row.store) && row.record.completionStatus) {
        const terminal = await request(tx.objectStore("history").get(row.record.id));
        if (terminal?.completionStatus === "completed") {
          // The completed receipt remains authoritative after Outbox deletion.
          if (row.record.completionStatus !== "completed") continue;
          const previous = await request(payloads.get(terminal.payloadId));
          if (!previous) throw new Error("Terminal acquisition payload missing");
          const saved = JSON.parse(previous.text);
          const verified = terminal.syncStatus === "synced" && saved.syncState?.gameResult === "saved"
            && saved.syncState?.researchHierarchy === "verified" && saved.syncState.expectedTrialCount === saved.trials?.length
            && saved.syncState.verifiedTrialCount === saved.trials?.length;
          if (verified) {
            const incoming = JSON.parse(row.payload.text);
            if (immutableTrialBytes(saved) !== immutableTrialBytes(incoming)) {
              const payload = await request(payloads.get(row.payload.id));
              if (payload && payload.text !== row.payload.text) throw new Error("Payload integrity mismatch");
              if (!payload) await request(payloads.put(row.payload));
              await request(tx.objectStore("recovery").put({ ...row.record,
                id: recordKey("terminal-conflict", row.record.id, row.payload.id), sourceType: "conflict", payloadId: row.payload.id }));
              committed.push(row); conflicts.push(row.record.resultId);
              continue;
            }
            if (row.store === "history" || acquisitionBytes(saved) === acquisitionBytes(incoming)) continue;
          }
        }
      }
      if (row.record.keepNewest && existing && (row.record.onlyIfAbsent || (Date.parse(existing.updatedAt) > Date.parse(row.record.updatedAt)
            && !(existing.completionStatus === "in_progress" && ["completed", "interrupted"].includes(row.record.completionStatus)))
          || (existing.completionStatus === "completed" && row.record.completionStatus && row.record.completionStatus !== "completed"))) continue;
      const previous = await request(payloads.get(row.payload.id));
      if (previous && previous.text !== row.payload.text) throw new Error("Payload integrity mismatch");
      if (!previous) await request(payloads.put(row.payload));
      await request(target.put({ ...row.record, payloadId: row.payload.id }));
      committed.push(row);
    }
  });
  await transaction(["payloads"], "readonly", async tx => {
    for (const row of committed) {
      const actual = await request(tx.objectStore("payloads").get(row.payload.id));
      if (actual?.text !== row.payload.text) throw new Error("Committed payload verification failed");
    }
  });
  if (conflicts.length) throw Object.assign(new Error("Conflicting acquisition retained for review"), { code: "ResultIntegrityConflict" });
  return { written: committed.length };
}
export async function readResultRows(name, ownerId) {
  return transaction([name, "payloads"], "readonly", async (tx) => {
    const rows = ownerId === undefined ? await request(tx.objectStore(name).getAll())
      : ownerId === null ? (await request(tx.objectStore(name).getAll())).filter((row) => row.ownerId === null)
        : await request(tx.objectStore(name).index("ownerId").getAll(ownerId));
    const payloads = new Map();
    const output = [];
    for (const row of rows) {
      if (!row.payloadId) { output.push(row); continue; }
      if (!payloads.has(row.payloadId)) payloads.set(row.payloadId, await request(tx.objectStore("payloads").get(row.payloadId)));
      const payload = payloads.get(row.payloadId);
      if (!payload) throw new Error("Result payload is missing");
      output.push({ ...row, value: payload.text });
    }
    return output;
  });
}
export async function persistResultEntry(entry) {
  const result = entry.result, id = recordKey(entry.ownerId, result.resultId);
  const metadata = { ...resultMetadata(result, entry.ownerId), id, revision: entry.revision,
    activeTabId: entry.activeTabId, recommendation: entry.recommendation || null, updatedAt: entry.updatedAt,
    localStatus: result.session?.status === "completed" ? "COMPLETED_LOCAL" : result.session?.status === "interrupted" ? "INTERRUPTED" : "IN_PROGRESS",
    syncPhase: entry.syncPhase || "PENDING_SYNC", syncErrorCode: entry.syncErrorCode || null,
    dataVersion: 1, createdAt: entry.createdAt || entry.updatedAt, retryCount: entry.retryCount || 0,
    retryClass: entry.retryClass || null, nextRetryAt: entry.nextRetryAt || null,
    serverRetryAt: entry.serverRetryAt || null,
    lastAttemptAt: entry.lastAttemptAt || null, lastErrorCode: entry.lastErrorCode || null, lastHttpStatus: entry.lastHttpStatus || null,
    failureKind: entry.failureKind || null,
    completionStatus: result.session?.status, keepNewest: true };
  const rows = ["outbox", "pending"].map((store) => ({ store, record: metadata, value: result }));
  if (result.session?.status === "interrupted") rows.push({ store: "interrupted", record: metadata, value: result });
  if (result.session?.status === "completed") rows.push({ store: "history", record: metadata, value: result });
  return commitResultRows(rows);
}
export async function acknowledgeResultEntry(entry, syncState) {
  const id = recordKey(entry.ownerId, entry.result.resultId);
  const result = { ...entry.result, syncStatus: "synced", syncState,
    rawResult: { ...entry.result.rawResult, syncStatus: "synced" } };
  const payload = await payloadFor(result);
  const removed = await transaction(["outbox", "pending", "interrupted", "history", "payloads", "metadata", "displayCache"], "readwrite", async (tx) => {
    const current = await request(tx.objectStore("outbox").get(id));
    if (current?.revision !== entry.revision) return false;
    await request(tx.objectStore("payloads").put(payload));
    await request(tx.objectStore("history").put({ ...current, ...resultMetadata(result, entry.ownerId), syncPhase: "SYNCED",
      retryClass: null, nextRetryAt: null, serverConfirmedAt: new Date().toISOString(), payloadId: payload.id }));
    // Raw acquisition ACK and the independent recommendation job commit atomically.
    // Reuse the verified payload by reference; never upload the raw hierarchy again for a policy retry.
    if (entry.recommendation && result.session?.mode === "training" && result.session.status === "completed" && result.rawResult?.completed !== false) {
      await request(tx.objectStore("metadata").put({ id: recordKey("recommendation", entry.ownerId, result.resultId),
        kind: "recommendation", ownerId: entry.ownerId, childId: result.child.childId, resultId: result.resultId,
        revision: entry.revision, recommendation: entry.recommendation, payloadId: payload.id, syncStatus: "pending",
        updatedAt: new Date().toISOString() }));
    }
    for (const name of ["outbox", "pending", "interrupted"]) await request(tx.objectStore(name).delete(id));
    await request(tx.objectStore("metadata").put({ id: recordKey("lastSync", entry.ownerId), ownerId: entry.ownerId, updatedAt: new Date().toISOString() }));
    const summary = { gameId: result.game?.gameId, mode: result.session?.mode, summary: result.summary, finishedAt: result.session?.finishedAt };
    await request(tx.objectStore("displayCache").put({ id, ownerId: entry.ownerId, resultId: result.resultId,
      cloudVerified: true, accessedAt: Date.now(), bytes: new TextEncoder().encode(JSON.stringify(summary)).byteLength, summary }));
    return true;
  });
  if (removed) await trimResultDisplayCache({ ownerId: entry.ownerId });
  return removed;
}

export async function updateResultEntrySyncPhase(entry, syncPhase, syncErrorCode = null, retry = {}) {
  const id = recordKey(entry.ownerId, entry.result.resultId);
  return transaction(["outbox", "pending"], "readwrite", async (tx) => {
    const store = tx.objectStore("outbox"), current = await request(store.get(id));
    if (current?.revision !== entry.revision) return false;
    for (const name of ["outbox", "pending"]) {
      const target = tx.objectStore(name), row = await request(target.get(id));
      if (row?.revision === entry.revision) await request(target.put({ ...row, syncPhase, syncErrorCode, ...retry }));
    }
    return true;
  });
}
export async function updateRecommendationRetry(entry, retry) {
  return transaction(["metadata"], "readwrite", async tx => {
    const store = tx.objectStore("metadata"), current = await request(store.get(entry.id));
    if (current?.revision !== entry.revision || current.ownerId !== entry.ownerId) return false;
    await request(store.put({ ...current, ...retry })); return true;
  });
}
export async function readLastResultConfirmation(ownerId) {
  return transaction(["metadata"], "readonly", async tx =>
    (await request(tx.objectStore("metadata").get(recordKey("lastSync", ownerId))))?.updatedAt || null);
}
export async function heartbeatResultEntry(entry) {
  const id = recordKey(entry.ownerId, entry.result.resultId);
  return transaction(["outbox", "pending"], "readwrite", async (tx) => {
    for (const name of ["outbox", "pending"]) {
      const store = tx.objectStore(name), current = await request(store.get(id));
      if (current?.revision === entry.revision && current.activeTabId && current.completionStatus === "in_progress") {
        await request(store.put({ ...current, updatedAt: new Date().toISOString() }));
      }
    }
  });
}
export async function readRecommendationJobs(ownerId) {
  return (await readResultRows("metadata", ownerId)).filter(row => row.kind === "recommendation")
    .map(({ value, ...row }) => ({ ...row, result: JSON.parse(value) }));
}
export async function acknowledgeRecommendationJob(entry) {
  return transaction(["metadata"], "readwrite", async (tx) => {
    const store = tx.objectStore("metadata"), current = await request(store.get(entry.id));
    if (current?.revision !== entry.revision || current.ownerId !== entry.ownerId) return false;
    await request(store.delete(entry.id));
    return true;
  });
}

// Commit an idempotency receipt and its display mirror together. Hashing stays
// outside the IDB transaction; the final write compares the previous payload ID.
export async function applyResultMirrorActionOnce({ ownerId, childId, resultId, key, update }) {
  const id = recordKey(ownerId, "localStorage", key, null);
  const receiptId = recordKey("completion-effect", ownerId, childId, resultId, key);
  for (let retry = 0; retry < 12; retry++) {
    const snapshot = await transaction(["metadata", "mirrors", "payloads"], "readonly", async tx => {
      const receipt = await request(tx.objectStore("metadata").get(receiptId));
      const mirror = await request(tx.objectStore("mirrors").get(id));
      const payload = mirror && await request(tx.objectStore("payloads").get(mirror.payloadId));
      if (mirror && !payload) throw new Error("Completion mirror payload missing");
      return { receipt, mirror, value: payload ? JSON.parse(payload.text) : null };
    });
    if (snapshot.receipt) return { value: snapshot.value, applied: false };
    const next = update(snapshot.value);
    const payload = await payloadFor(next.value);
    const committed = await transaction(["metadata", "mirrors", "payloads"], "readwrite", async tx => {
      const receipts = tx.objectStore("metadata"), mirrors = tx.objectStore("mirrors");
      if (await request(receipts.get(receiptId))) return false;
      const current = await request(mirrors.get(id));
      if (current?.payloadId !== snapshot.mirror?.payloadId) return false;
      await request(tx.objectStore("payloads").put(payload));
      await request(mirrors.put({ ...resultMetadata({}, ownerId), id, childId, area: "localStorage", key,
        scopeChildId: null, tabId: null, payloadId: payload.id }));
      await request(receipts.put({ id: receiptId, kind: "completion-effect", ownerId, childId, resultId,
        updatedAt: new Date().toISOString() }));
      return true;
    });
    if (committed) return { ...next, applied: true };
  }
  throw Object.assign(new Error("Concurrent completion effect could not commit"), { code: "StorageWriteConflict" });
}

export async function removeResultMirror(ownerId, area, key, childId = null) {
  await transaction(["mirrors", "recovery"], "readwrite", async (tx) => {
    const id = recordKey(ownerId, area, key, childId), previous = await request(tx.objectStore("mirrors").get(id));
    if (previous) await request(tx.objectStore("recovery").put({ ...previous,
      id: recordKey("removed-mirror", id, previous.payloadId), sourceType: "retained-mirror" }));
    await request(tx.objectStore("mirrors").delete(id));
  });
}
export async function withResultStoreLease(name, run) {
  const token = crypto.randomUUID(), id = recordKey("lease", name), started = Date.now();
  const acquire = () => transaction(["metadata"], "readwrite", async (tx) => {
    const store = tx.objectStore("metadata"), previous = await request(store.get(id));
    if (previous && previous.expiresAt > Date.now() && previous.token !== token) return false;
    await request(store.put({ id, token, expiresAt: Date.now() + 30000 })); return true;
  });
  while (!await acquire()) {
    if (Date.now() - started > 5000) throw Object.assign(new Error("Another tab is migrating"), { code: "MigrationInterrupted" });
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const timer = setInterval(() => { void acquire().catch(() => {}); }, 10000);
  try { return await run(); }
  finally {
    clearInterval(timer);
    await transaction(["metadata"], "readwrite", async (tx) => {
      const store = tx.objectStore("metadata");
      if ((await request(store.get(id)))?.token === token) await request(store.delete(id));
    });
  }
}
export async function probeResultDatabase() {
  const id = recordKey("probe", crypto.randomUUID());
  await transaction(["metadata"], "readwrite", async (tx) => {
    await request(tx.objectStore("metadata").put({ id, value: "1" }));
    if ((await request(tx.objectStore("metadata").get(id)))?.value !== "1") throw new Error("IndexedDB probe not acknowledged");
    await request(tx.objectStore("metadata").delete(id));
  });
}
// Only cloud-verified, disposable summaries are eligible for LRU removal.
// Research payloads, outboxes, interrupted acquisitions and conflicts are excluded.
export async function trimResultDisplayCache({ ownerId, maxEntries = 100, maxBytes = 262144 } = {}) {
  if (!ownerId) return;
  return transaction(["displayCache"], "readwrite", async (tx) => {
    const store = tx.objectStore("displayCache"), rows = await request(store.getAll());
    const eligible = rows.filter((row) => row.ownerId === ownerId && row.cloudVerified === true).sort((a, b) => b.accessedAt - a.accessedAt);
    let bytes = 0;
    for (let index = 0; index < eligible.length; index += 1) {
      bytes += eligible[index].bytes || 0;
      if (index >= maxEntries || bytes > maxBytes) await request(store.delete(eligible[index].id));
    }
  });
}
export async function resultDatabaseStatistics() {
  return transaction(RESULT_STORES, "readonly", async (tx) => {
    const stores = {};
    for (const name of RESULT_STORES) {
      const rows = await request(tx.objectStore(name).getAll());
      stores[name] = { entries: rows.length, payloadBytes: name === "payloads" ? rows.reduce((sum, row) => sum + row.bytes, 0) : undefined };
    }
    const history = await request(tx.objectStore("history").getAll());
    const recovery = await request(tx.objectStore("recovery").getAll());
    const migration = await request(tx.objectStore("migration").getAll());
    const payloads = new Map((await request(tx.objectStore("payloads").getAll())).map((row) => [row.id, row.bytes]));
    return { database: RESULT_DATABASE, schemaVersion: RESULT_SCHEMA_VERSION, stores,
      syncedResults: history.filter((row) => row.syncStatus === "synced").length,
      unassignedRecoveryEntries: recovery.filter((row) => !row.ownerId).length,
      damagedRecoveryEntries: recovery.filter((row) => row.parseable === false).length,
      archiveBytes: recovery.filter((row) => row.sourceType === "legacy").reduce((sum, row) => sum + (payloads.get(row.payloadId) || 0), 0),
      conflictBytes: recovery.filter((row) => row.sourceType === "conflict").reduce((sum, row) => sum + (payloads.get(row.payloadId) || 0), 0),
      verifiedMigrations: migration.filter((row) => row.status === "verified").length,
      interruptedMigrations: migration.filter((row) => row.status !== "verified").length,
      lastSyncAt: (await request(tx.objectStore("metadata").get("lastSync")))?.updatedAt || null };
  });
}
