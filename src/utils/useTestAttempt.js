import { useEffect, useMemo, useRef } from "react";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";
import { createResultId, getCurrentChild, normalizeGameResult } from "./resultManager";
import { rememberResultAcquisition } from "./resultIdentity";
import {
  getResultSyncAccountId, getResultSyncTabId, queueGameResult,
  registerLiveAttempt, unregisterLiveAttempt,
} from "./resultSync";

export function createTestAttempt({ gameId, difficulty = "normal", route, mode = "test", ownerId: capturedOwner }) {
  // Capture the mode for this attempt, including its unmount/pagehide cleanup.
  // QA still computes an immediate result but never records checkpoints.
  if (isTemporaryGameTesting()) {
    return { begin: () => ({}), checkpoint: () => {}, complete: (raw) => raw, interrupt: () => {} };
  }
  let attempt = null;
  const persist = (active) => {
    const snapshot = JSON.stringify(attempt.raw);
    const result = snapshot === attempt.lastSnapshot ? attempt.lastResult : normalizeGameResult({
      rawResult: attempt.raw, gameId, mode, difficulty,
      route, child: attempt.child, visibleRoles: ["child", "parent", "clinician"],
    });
    attempt.raw.behavioral = result.behavioral;
    // A heartbeat refreshes the lease metadata, not another full Trial blob.
    // Only changed acquisition data creates a new immutable payload version.
    attempt.lastSnapshot = JSON.stringify(attempt.raw);
    attempt.lastResult = result;
    const entry = queueGameResult(result, { ownerId: attempt.ownerId, activeTabId: active ? getResultSyncTabId() : null,
      recommendation: attempt.identity.recommendation });
    if (entry) attempt.identity.recommendation = entry.recommendation;
  };
  const recorder = {
    begin(child = getCurrentChild()) {
      if (attempt) recorder.interrupt("restarted");
      const startedAt = new Date().toISOString();
      const resultId = createResultId({ gameId, mode, childId: child?.childId || child?.id });
      const ownerId = capturedOwner !== undefined ? capturedOwner : getResultSyncAccountId() || child?.guardian_id || null;
      attempt = { child: child || {}, ownerId, raw: { resultId, startedAt, status: "in_progress", syncOwnerId: ownerId, trials: [] } };
      attempt.identity = { ownerId, child: attempt.child };
      rememberResultAcquisition(resultId, attempt.identity);
      registerLiveAttempt(resultId);
      persist(true);
      return attempt.raw;
    },
    checkpoint(raw = {}) {
      if (!attempt) return;
      attempt.raw = { ...attempt.raw, ...raw, resultId: attempt.raw.resultId, startedAt: attempt.raw.startedAt, status: "in_progress" };
      persist(true);
    },
    complete(raw) {
      if (!attempt) recorder.begin();
      const result = {
        ...raw, resultId: attempt.raw.resultId, startedAt: mode === "training" ? raw.startedAt || attempt.raw.startedAt : attempt.raw.startedAt,
        childId: attempt.child.childId || attempt.child.id || raw.childId,
        behavioral: attempt.raw.behavioral, syncOwnerId: attempt.ownerId,
        status: raw.status === "aborted" ? "interrupted" : raw.status || "completed",
        finishedAt: raw.finishedAt || raw.endedAt || raw.generatedAt || new Date().toISOString(),
        syncStatus: "pending",
      };
      attempt.raw = result;
      // Durable completion precedes legacy display caches and navigation.
      persist(false);
      unregisterLiveAttempt(result.resultId);
      attempt = null;
      return result;
    },
    interrupt(reason = "left_test") {
      if (!attempt) return;
      const finishedAt = new Date().toISOString();
      attempt.raw = {
        ...attempt.raw, status: "interrupted", finishedAt, completionReason: reason,
        totalPlayTime: Math.max(0, (Date.parse(finishedAt) - Date.parse(attempt.raw.startedAt)) / 1000),
      };
      persist(false);
      unregisterLiveAttempt(attempt.raw.resultId);
      attempt = null;
    },
  };
  return recorder;
}

export function useTestAttempt(options) {
  const optionsRef = useRef(options);
  const recorder = useMemo(() => createTestAttempt(optionsRef.current), []);
  useEffect(() => {
    const pageHide = (event) => {
      if (event.persisted) recorder.checkpoint();
      else recorder.interrupt("page_closed");
    };
    const heartbeat = window.setInterval(() => recorder.checkpoint(), 15000);
    window.addEventListener("pagehide", pageHide);
    return () => {
      window.clearInterval(heartbeat);
      window.removeEventListener("pagehide", pageHide);
      recorder.interrupt("left_test");
    };
  }, [recorder]);
  return recorder;
}
