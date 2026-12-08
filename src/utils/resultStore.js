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
export async function commitResultRows(rows) {
  const prepared = await Promise.all(rows.map(async (row) => ({ ...row, payload: await payloadFor(row.value) })));
  const names = [...new Set(["payloads", ...rows.map((row) => row.store)])];
  const committed = [];
  await transaction(names, "readwrite", async (tx) => {
    const payloads = tx.objectStore("payloads");
    for (const row of prepared) {
      const target = tx.objectStore(row.store);
      const existing = await request(target.get(row.record.id));
      if (row.record.keepNewest && existing && (row.record.onlyIfAbsent || Date.parse(existing.updatedAt) > Date.parse(row.record.updatedAt)
          || (existing.completionStatus === "completed" && row.record.completionStatus && row.record.completionStatus !== "completed"))) continue;
      const previous = await request(payloads.get(row.payload.id));
      if (previous && previous.text !== row.payload.text) throw new Error("Payload integrity mismatch");
      if (!previous) await request(payloads.put(row.payload));
      await request(target.put({ ...row.record, payloadId: row.payload.id }));
      committed.push(row);
    }
  });
  // A successful request is insufficient. Verify immutable bytes after commit.
  await transaction(["payloads"], "readonly", async (tx) => {
    for (const row of committed) {
      const actual = await request(tx.objectStore("payloads").get(row.payload.id));
      if (actual?.text !== row.payload.text) throw new Error("Committed payload verification failed");
    }
  });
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
    completionStatus: result.session?.status, keepNewest: true };
  const rows = ["outbox", "pending"].map((store) => ({ store, record: metadata, value: result }));
  if (result.session?.status === "interrupted") rows.push({ store: "interrupted", record: metadata, value: result });
  if (result.session?.status === "completed") rows.push({ store: "history", record: metadata, value: result });
  await commitResultRows(rows);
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
    await request(tx.objectStore("history").put({ ...current, ...resultMetadata(result, entry.ownerId), payloadId: payload.id }));
    for (const name of ["outbox", "pending", "interrupted"]) await request(tx.objectStore(name).delete(id));
    await request(tx.objectStore("metadata").put({ id: "lastSync", updatedAt: new Date().toISOString() }));
    const summary = { gameId: result.game?.gameId, mode: result.session?.mode, summary: result.summary, finishedAt: result.session?.finishedAt };
    await request(tx.objectStore("displayCache").put({ id, ownerId: entry.ownerId, resultId: result.resultId,
      cloudVerified: true, accessedAt: Date.now(), bytes: new TextEncoder().encode(JSON.stringify(summary)).byteLength, summary }));
    return true;
  });
  if (removed) await trimResultDisplayCache({ ownerId: entry.ownerId });
  return removed;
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
