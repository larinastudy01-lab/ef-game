import { gameLocalStorage as localStorage, gameSessionStorage as sessionStorage } from "../temporaryGameTesting/runtime";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { currentVerificationTicket, getVerifiedPatient, getVerifiedRole, getVerifiedUser, invalidateVerifiedAccess, invalidateVerifiedPatients, isVerificationCurrent, observeVerifiedAuth } from "../lib/accessVerification";
import { measurePhase, measureSync } from "../lib/performance";
import { ACTIVE_PATIENT_EVENT } from "../utils/activePatientStorage";
import { areResultMirrorsReady, RESULT_SYNC_EVENT, retryResultStorage } from "../utils/resultSync";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";
import "./ResultAccessRoute.css";

const FAMILY_ROLES = ["guardian", "parent"];
const CLINICAL_ROLES = ["clinician", "medical", "doctor"];
const CHECK_TIMEOUT_MS = 10000;
const FOCUS_CHECK_INTERVAL_MS = 30000;
const mirrorsReady = (owner) => measureSync("access.mirrors", () => areResultMirrorsReady(owner));

function resultPatientId(state) {
  const result = state.resultData || state.result || {};
  const explicit = [state.childId, state.patientId, result.childId, result.patientId,
    result.patient_id, result.child?.childId, result.child?.id].filter(Boolean).map(String);
  if (new Set(explicit).size > 1) return null;
  if (explicit.length) {
    const active = localStorage.getItem("ef_active_patient_id") || sessionStorage.getItem("ef_active_patient_id");
    return !active || active === explicit[0] ? explicit[0] : null;
  }
  for (const storage of [localStorage, sessionStorage]) {
    for (const key of ["ef_active_patient_id", "currentChildId", "selectedChildId", "currentPatientId", "selectedPatientId"]) {
      const id = storage.getItem(key);
      if (id) return id;
    }
    for (const key of ["currentChild", "selectedChild", "currentPatient", "selectedPatient", "activeChild"]) {
      let child;
      try { child = JSON.parse(storage.getItem(key)); } catch { child = null; }
      const id = child?.childId || child?.id || child?.patientId;
      if (id) return String(id);
    }
  }
  return null;
}

// Local result readers retain their legacy contracts. Authorize their entire
// render before any cached payload is read; RLS checks the selected patient.
export default function ResultAccessRoute({ children, audience = "family", allowGameTesting = false, requirePatient = true }) {
  const location = useLocation();
  const scope = `${location.key}:${audience}:${requirePatient}`;
  const [access, setAccess] = useState({ state: "checking", ownerId: null });
  const [retryCount, setRetryCount] = useState(0);
  const [patientRevision, setPatientRevision] = useState(0);
  const testing = allowGameTesting && isTemporaryGameTesting();
  useEffect(() => {
    if (testing) return undefined;
    let active = true;
    let revision = 0;
    let inFlight = null;
    let authTimer;
    let observedOwner;
    let currentState = "checking";
    let lastValidatedAt = 0;
    let recoverStorage = retryCount > 0;
    const commit = (state, ownerId = null) => {
      currentState = state;
      if (active) setAccess({ state, ownerId, scope, locationState: location.state, ticket: currentVerificationTicket() });
    };
    const invalidate = () => {
      ++revision;
      window.clearTimeout(authTimer);
      if (inFlight) {
        window.clearTimeout(inFlight.timer);
        inFlight.controller.abort();
        inFlight = null;
      }
    };
    const validate = async () => {
      // Sync and focus notifications share the current check instead of making
      // its eventual response obsolete and starting another network request.
      if (!active || inFlight) return;
      const request = { revision: ++revision, controller: new AbortController() };
      inFlight = request;
      const current = () => active && request.revision === revision;
      commit("checking");
      const finish = (state, ownerId = null) => {
        if (!current()) return;
        if (state === "allowed") {
          // An account/mirror change during either database request must not
          // authorize a legacy reader with another account's cached results.
          if (observedOwner !== ownerId) return;
          if (!mirrorsReady(ownerId)) { commit("storage", ownerId); return; }
          lastValidatedAt = Date.now();
        }
        commit(state, ownerId);
      };
      request.timer = window.setTimeout(() => {
        if (!current()) return;
        invalidate();
        commit("timeout");
      }, CHECK_TIMEOUT_MS);
      try {
        if (recoverStorage) {
          recoverStorage = false;
          invalidateVerifiedAccess();
          await measurePhase("access.storage-retry", retryResultStorage);
          if (!current()) return;
        }
        const user = await getVerifiedUser();
        if (!current()) return;
        if (!user) { finish("denied"); return; }
        const ownerId = user.id;
        if (observedOwner !== undefined && observedOwner !== ownerId) { finish("denied"); return; }
        observedOwner = ownerId;
        if (!mirrorsReady(ownerId)) { finish("storage", ownerId); return; }
        const role = await getVerifiedRole(user);
        if (!current()) return;
        const allowed = audience === "clinical" ? CLINICAL_ROLES
          : audience === "shared" ? [...FAMILY_ROLES, ...CLINICAL_ROLES] : FAMILY_ROLES;
        if (!allowed.includes(role)) { finish("denied"); return; }
        if (!requirePatient) { finish("allowed", ownerId); return; }
        const patientId = resultPatientId(location.state || {});
        if (!patientId) { finish("denied"); return; }
        const patient = await getVerifiedPatient(user, patientId);
        if (!current()) return;
        if (!patient || (FAMILY_ROLES.includes(role) && patient.guardian_id !== ownerId)) {
          finish("denied"); return;
        }
        finish("allowed", ownerId);
      } catch (error) { finish(error?.code === "VERIFICATION_TIMEOUT" ? "timeout" : "denied"); }
      finally {
        window.clearTimeout(request.timer);
        if (inFlight === request) inFlight = null;
      }
    };
    const refresh = () => { void validate(); };
    const scheduleRefresh = () => {
      window.clearTimeout(authTimer);
      authTimer = window.setTimeout(() => { if (active) refresh(); }, 0);
    };
    const syncChanged = () => {
      if (!observedOwner) return;
      const ready = mirrorsReady(observedOwner);
      if (currentState === "allowed" && !ready) {
        invalidate();
        commit("storage", observedOwner);
      } else if (currentState === "storage" && ready) {
        // Retry only an actual isolation recovery, not routine upload events.
        scheduleRefresh();
      }
    };
    const focusChanged = () => {
      measureSync("access.focus-online", () => undefined);
      if (currentState === "allowed" && areResultMirrorsReady(observedOwner)
        && Date.now() - lastValidatedAt < FOCUS_CHECK_INTERVAL_MS) return;
      refresh();
    };
    refresh(); // Establish the shared observer before this route's subscription.
    // Auth callbacks must return before making another Supabase auth request.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      measureSync("access.auth-event", () => observeVerifiedAuth(event, session));
      const nextOwner = session?.user?.id || null;
      if (event === "SIGNED_OUT") {
        observedOwner = null;
        invalidate();
        commit("denied");
        return;
      }
      if (!nextOwner) return;
      if (event === "INITIAL_SESSION" && observedOwner === undefined) {
        observedOwner = nextOwner;
        return;
      }
      if (nextOwner === observedOwner && ["INITIAL_SESSION", "SIGNED_IN", "TOKEN_REFRESHED"].includes(event)) return;
      observedOwner = nextOwner;
      invalidate();
      commit("checking");
      scheduleRefresh();
    });
    window.addEventListener(RESULT_SYNC_EVENT, syncChanged);
    window.addEventListener("focus", focusChanged);
    window.addEventListener("online", focusChanged);
    const patientChanged = () => {
      if (!requirePatient) return;
      invalidateVerifiedPatients();
      invalidate(); commit("checking"); setPatientRevision(value => value + 1);
    };
    const storageChanged = (event) => { if (event.key === "ef_active_patient_id") patientChanged(); };
    window.addEventListener(ACTIVE_PATIENT_EVENT, patientChanged);
    window.addEventListener("storage", storageChanged);
    return () => {
      active = false;
      invalidate();
      data?.subscription?.unsubscribe();
      window.removeEventListener(RESULT_SYNC_EVENT, syncChanged);
      window.removeEventListener("focus", focusChanged);
      window.removeEventListener("online", focusChanged);
      window.removeEventListener(ACTIVE_PATIENT_EVENT, patientChanged);
      window.removeEventListener("storage", storageChanged);
    };
  }, [audience, location.key, location.state, testing, requirePatient, scope, retryCount, patientRevision]);

  if (testing) return children;
  // A route/selected-patient change must not reuse the preceding page's grant
  // for the render before its new effect begins.
  const state = access.scope === scope && access.locationState === location.state ? access.state : "checking";
  if (state === "allowed" && isVerificationCurrent(access.ticket) && areResultMirrorsReady(access.ownerId)) return children;
  const storageBlocked = state === "storage" || state === "allowed";
  const checking = state === "checking";
  const title = checking ? "正在準備頁面" : state === "timeout" ? "連線時間較長"
    : storageBlocked ? "本機資料需要重新整理" : "目前無法開啟頁面";
  const message = checking ? "正在確認登入與個案資料，請稍候。"
    : state === "timeout" ? "目前無法完成資料確認，請檢查網路連線後重試。"
      : storageBlocked ? "本機結果尚未完成帳號隔離，暫時無法顯示。請按重新嘗試；若持續失敗，請暫停測驗並聯絡管理者。請保留瀏覽器資料。"
        : "無法讀取這個個案的結果。請確認登入身分、個案授權及網路連線。";
  return <main className="result-access-page">
    <section className="result-access-card" role={checking ? "status" : "alert"} aria-live="polite" aria-atomic="true">
      <span className={`result-access-icon${checking ? " is-loading" : ""}`} aria-hidden="true">{checking ? "" : "!"}</span>
      <h1>{title}</h1>
      <p>{message}</p>
      {!checking && <div className="result-access-actions">
        <button type="button" onClick={() => setRetryCount((count) => count + 1)}>重新嘗試</button>
        {state === "denied" && <Link to={audience === "clinical" ? "/clinician-login" : "/login"}>重新登入</Link>}
        <Link to="/">返回首頁</Link>
      </div>}
    </section>
  </main>;
}
