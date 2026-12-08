// Included only in the isolated localhost audit bundle, never the product build.
import { supabase } from "../src/lib/supabaseClient";
import { createTestAttempt } from "../src/utils/useTestAttempt";
import { saveUnifiedResult, normalizeGameResult } from "../src/utils/resultManager";
import { getEconomy } from "../src/utils/economyManager";
import { buildBehavioralHierarchy } from "../src/analytics/trials/buildBehavioralHierarchy";
import { readBehavioralRows, readBehavioralDerivations, behavioralDerivationRows, sameBehavioralData } from "../src/lib/behavioralSync";
import * as runtime from "../src/utils/resultStorageRuntime";
import * as store from "../src/utils/resultStore";
import * as sync from "../src/utils/resultSync";
import { gameLocalStorage } from "../src/temporaryGameTesting/runtime";
import { getReliabilityDiagnostics } from "../src/utils/reliabilityDiagnostics";
import { createOnlineRecommendation } from "../src/analytics/recommendation/onlineRecommendation";

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function ready(ownerId) {
  for (let n = 0; n < 1000; n++) {
    if (runtime.isResultStorageReady(ownerId)) return;
    await delay(10);
  }
  throw Error("ISOLATED_ACCOUNT_STORAGE_NOT_READY");
}
runtime.enableDurableResultStorage();
sync.startResultSync();
let child, recorder, raw, normalized, originalPut;
window.concurrencyAudit = {
  runtime, store, sync, supabase, getReliabilityDiagnostics,
  async login(account) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: account.email, password: account.password });
    if (error) throw error;
    if (data.user.id !== account.ownerId) throw Error("AUTH_IDENTITY_MISMATCH");
    await ready(account.ownerId);
    child = { childId: account.patientId, id: account.patientId, guardian_id: account.ownerId };
    gameLocalStorage.setItem("currentChild", JSON.stringify(child));
    gameLocalStorage.setItem("currentChildId", child.childId);
    await runtime.waitForDurableStorage();
    return { ownerMatches: sync.getResultSyncAccountId() === account.ownerId };
  },
  async signOut() { const { error } = await supabase.auth.signOut({ scope: "local" }); if (error) throw error; },
  async begin(game, mode, count = 24) {
    recorder = createTestAttempt({ gameId: game, mode, ownerId: sync.getResultSyncAccountId() });
    recorder.begin(child);
    // Synthetic transport fixtures, not a replacement for actual six-game protocol tests.
    raw = { gameId: game, mode, completed: true, stars: 2, score: 60, difficulty: "normal",
      trials: Array.from({ length: count }, (_, index) => ({ trialIndex: index + 1, isCorrect: index % 3 !== 0,
        correct: index % 3 !== 0, reactionTime: 600 + index, syntheticMarker: "trial-" + index })) };
    recorder.checkpoint({ trials: raw.trials });
    await runtime.waitForDurableStorage();
    const entry = sync.readResultOutbox().find(row => row.result.session.status === "in_progress");
    if (!entry) throw Error("CHECKPOINT_NOT_DURABLE");
    return { id: entry.result.resultId, trialCount: entry.result.trials.length };
  },
  async complete() {
    const completed = recorder.complete(raw);
    normalized = saveUnifiedResult({ rawResult: completed, gameId: raw.gameId, mode: raw.mode, child });
    await runtime.waitForDurableStorage();
    return { id: normalized.resultId, behavioral: normalized.behavioral, trials: normalized.trials, session: normalized.session };
  },
  async duplicateComplete() {
    const completed = recorder.complete({ ...raw });
    const repeated = saveUnifiedResult({ rawResult: completed, gameId: raw.gameId, mode: raw.mode, child });
    await runtime.waitForDurableStorage();
    return { id: repeated.resultId, economy: getEconomy(child.childId) };
  },
  async flush() { await sync.flushResultOutbox(); return sync.getResultSyncState(); },
  async loadForAudit(id) {
    const row = (await store.readResultRows("history", sync.getResultSyncAccountId())).find(row => row.resultId === id);
    if (!row) throw Error("DURABLE_HISTORY_NOT_FOUND");
    normalized = JSON.parse(row.value);
  },
  async clearRewardProjection() {
    const before = getEconomy(child.childId);
    gameLocalStorage.setItem("ef_economy_" + child.childId, JSON.stringify({ ...before, rewardedResults: [] }));
    await runtime.waitForDurableStorage();
    return before.coins;
  },
  state: () => ({ ...sync.getResultSyncState(), economy: getEconomy(child?.childId) }),
  recommend: game => createOnlineRecommendation({ patientId: child.childId, allowedTasks: [game] }),
  async integrity(id) {
    const { data: main, error } = await supabase.from("game_results").select("*").eq("id", id).single();
    if (error) throw error;
    const expected = buildBehavioralHierarchy(normalized);
    const sessions = await readBehavioralRows(supabase, "behavioral_sessions", query => query.eq("source_result_id", id));
    const tasks = await readBehavioralRows(supabase, "behavioral_task_sessions", query => query.eq("session_id", expected.session.sessionId));
    const trials = await readBehavioralRows(supabase, "behavioral_trials", query => query.eq("task_session_id", expected.taskSession.taskSessionId));
    const derivations = (await readBehavioralDerivations(supabase, expected.trials.map(trial => trial.trialId))).filter(row => row.is_current);
    const expectedDerivations = behavioralDerivationRows(expected, sessions[0]?.participant_id);
    const participants = await readBehavioralRows(supabase, "research_participants", query => query.eq("patient_id", child.childId));
    const { data: visible, error: visibilityError } = await supabase.from("game_results").select("guardian_id,patient_id");
    if (visibilityError) throw visibilityError;
    return { resultId: main.id, trialIds: trials.map(row => row.id), sessionId: sessions[0]?.id,
      taskId: tasks[0]?.id, trialCount: trials.length,
      ownerMatches: main.guardian_id === sync.getResultSyncAccountId() && main.patient_id === child.childId,
      foreignRowsVisible: visible.filter(row => row.guardian_id !== sync.getResultSyncAccountId() || row.patient_id !== child.childId).length,
      resultMatches: sameBehavioralData(main.payload.trials, normalized.trials),
      rawMatches: trials.length === expected.trials.length && expected.trials.every(trial =>
        sameBehavioralData(trials.find(row => row.id === trial.trialId)?.raw_data, trial.rawData)),
      derivationsMatch: derivations.length === expectedDerivations.length && expectedDerivations.every(row => {
        const actual = derivations.find(stored => stored.trial_id === row.trial_id);
        return actual && Object.keys(row).every(key => sameBehavioralData(actual[key], row[key]));
      }),
      associationsMatch: sessions.length === 1 && tasks.length === 1 && participants.length === 1
        && sessions[0].participant_id === participants[0].id && tasks[0].session_id === sessions[0].id,
      status: main.payload.session.status, syncState: main.payload.syncState };
  },
  failIndexedDB() {
    originalPut = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "payloads" || this.name === "outbox") throw new DOMException("Synthetic isolated IDB fault", "QuotaExceededError");
      return originalPut.apply(this, args);
    };
  },
  async failCheckpoint() {
    recorder.checkpoint({ storageFailureProbe: true });
    await runtime.waitForDurableStorage();
  },
  async recoverIndexedDB() {
    IDBObjectStore.prototype.put = originalPut;
    const stopped = recorder.suspend("storage_failed");
    if (stopped) normalized = normalizeGameResult({ rawResult: stopped, gameId: raw.gameId, mode: raw.mode, child });
    await sync.retryResultStorage();
    await runtime.waitForDurableStorage();
  },
};
