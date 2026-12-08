// Isolated test bundle. Never imported by the application or production build.
import "./p0-concurrency-browser-entry";
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import TestPageSRT from "../src/pages/TestPage_SRT";
import { gameLocalStorage } from "../src/temporaryGameTesting/runtime";
import { createTestAttempt } from "../src/utils/useTestAttempt";
import { saveUnifiedResult } from "../src/utils/resultManager";
import { waitForDurableStorage } from "../src/utils/resultStorageRuntime";
import { getResultSyncAccountId } from "../src/utils/resultSync";
import { readClinicalPages, verifyClinicalCloudRecords } from "../src/lib/clinicalRecordIntegrity";
import { readBehavioralRows, sameBehavioralData } from "../src/lib/behavioralSync";
import { supabase } from "../src/lib/supabaseClient";
import { describeRecord } from "../src/utils/professionalMetrics";
let root, saved;
window.srtPilotAudit = {
  mount(version) {
    const child = JSON.parse(gameLocalStorage.getItem("currentChild"));
    gameLocalStorage.setItem(`srtTestLastVersion_${child.childId}`, version === "02" ? "01" : "02");
    const host = document.createElement("div"); document.body.append(host);
    root = createRoot(host); root.render(<MemoryRouter><TestPageSRT /></MemoryRouter>);
  },
  result: () => JSON.parse(gameLocalStorage.getItem("srtTestResult")),
  async persist(raw) {
    const child = JSON.parse(gameLocalStorage.getItem("currentChild"));
    const recorder = createTestAttempt({ gameId: "SRT", mode: "test", ownerId: getResultSyncAccountId() });
    recorder.begin(child); recorder.checkpoint({ protocolVersion: raw.protocolVersion, protocol: raw.protocol, trials: raw.trials });
    saved = recorder.complete({ ...raw, childId: child.childId });
    const result = saveUnifiedResult({ rawResult: saved, gameId: "SRT", mode: "test", difficulty: "normal", child });
    await waitForDurableStorage(); return result.resultId;
  },
  async verify(id) {
    const rows = await readClinicalPages(supabase, "game_results", "*", q => q.eq("id", id));
    const checked = await verifyClinicalCloudRecords(supabase, rows); const row = checked[0];
    const sessions = await readBehavioralRows(supabase, "behavioral_sessions", q => q.eq("source_result_id", id));
    const tasks = await readBehavioralRows(supabase, "behavioral_task_sessions", q => q.eq("session_id", sessions[0].id));
    const trials = await readBehavioralRows(supabase, "behavioral_trials", q => q.eq("task_session_id", tasks[0].id));
    const { data: visible, error } = await supabase.from("game_results").select("guardian_id"); if (error) throw error;
    const medical = describeRecord({ gameKey: "SRT", type: "test", raw: row, trials: row.payload.trials });
    return { verified: row.payload.syncState.researchHierarchy === "verified", rawMatches: sameBehavioralData(row.payload.rawResult.trials, saved.trials),
      rawTrialMatches: trials.length === saved.trials.length && saved.trials.every(t => trials.some(r => r.trial_index === t.trialIndex && sameBehavioralData(r.raw_data, t))),
      protocolVersion: tasks[0].raw_task_data?.protocolVersion || tasks[0].raw_data?.protocolVersion,
      ownerMatches: row.guardian_id === getResultSyncAccountId(), foreignVisible: visible.filter(r => r.guardian_id !== getResultSyncAccountId()).length,
      trialIds: trials.map(t => t.id), sessionId: sessions[0].id, resultId: id, medicalEligible: medical.dataIntegrity.eligibleForFormal, medicalTrials: medical.total };
  },
};
