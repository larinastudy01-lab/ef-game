import { useCallback, useEffect, useRef } from "react";
import { gameLocalStorage } from "../temporaryGameTesting/runtime";
import { getDurableResultStorageOwner, RESULT_STORAGE_EVENT } from "./resultStorageRuntime";
import { isDurableResultStorageEnabled } from "./resultStorageRuntime";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";
import { createTestAttempt } from "./useTestAttempt";

export function useResultAcquisitionIdentity(gameId) {
  const identity = useRef({ ownerId: null, child: null, checkpoint: () => {}, complete: (raw) => raw });
  const capture = useCallback(() => {
    if (identity.current.child) return;
    let child;
    try { child = JSON.parse(gameLocalStorage.getItem("currentChild") || "null"); } catch { return; }
    const ownerId = getDurableResultStorageOwner();
    if (ownerId && (child?.childId || child?.id)) {
      const recorder = createTestAttempt({ gameId, mode: "training", ownerId });
      let begun = false, completed = false;
      identity.current = { ownerId, child,
        checkpoint(raw) {
          if (!isDurableResultStorageEnabled() || isTemporaryGameTesting()) return;
          if (completed && raw?.trials?.length === 0) { completed = false; begun = false; }
          if (completed) return;
          if (!begun) { recorder.begin(child); begun = true; }
          recorder.checkpoint(raw);
        },
        complete(raw) {
          if (completed || !isDurableResultStorageEnabled() || isTemporaryGameTesting()) return raw;
          if (!begun) { recorder.begin(child); begun = true; }
          completed = true;
          return recorder.complete(raw);
        },
        heartbeat: () => { if (begun && !completed) recorder.checkpoint(); },
        interrupt: () => { if (begun && !completed) recorder.interrupt("left_training"); },
      };
    }
  }, [gameId]);
  capture();
  useEffect(() => {
    if (!isDurableResultStorageEnabled() || isTemporaryGameTesting()) return undefined;
    window.addEventListener(RESULT_STORAGE_EVENT, capture);
    const interrupt = (event) => { if (event?.persisted) identity.current.heartbeat?.(); else identity.current.interrupt?.(); };
    const heartbeat = window.setInterval(() => identity.current.heartbeat?.(), 15000);
    window.addEventListener("pagehide", interrupt);
    return () => {
      window.removeEventListener(RESULT_STORAGE_EVENT, capture);
      window.removeEventListener("pagehide", interrupt);
      window.clearInterval(heartbeat);
      interrupt();
    };
  }, [capture]);
  return identity;
}
