import { useEffect, useRef } from "react";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";
import { getDurableStorageState, isDurableResultStorageEnabled, RESULT_STORAGE_EVENT } from "./resultStorageRuntime";

export function useAttemptLifecycle(recorder, { enabled = true, reason = "left_test" } = {}) {
  const mounted = useRef(false);
  useEffect(() => {
    if (!enabled || isTemporaryGameTesting()) return undefined;
    mounted.current = true;
    const current = () => recorder.current || recorder;
    const heartbeat = () => current().heartbeat ? current().heartbeat() : current().checkpoint();
    const pageHide = (event) => {
      if (event.persisted) heartbeat();
      else current().interrupt("page_closed");
    };
    const storageChanged = () => {
      if (isDurableResultStorageEnabled() && getDurableStorageState().error) current().suspend?.("storage_failed");
    };
    const timer = window.setInterval(heartbeat, 15000);
    window.addEventListener("pagehide", pageHide);
    window.addEventListener(RESULT_STORAGE_EVENT, storageChanged);
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
      window.removeEventListener("pagehide", pageHide);
      window.removeEventListener(RESULT_STORAGE_EVENT, storageChanged);
      // React's effect replay immediately reattaches this same instance. Only a
      // genuine unmount still has no attachment when the microtask executes.
      void Promise.resolve().then(() => {
        if (mounted.current) return;
        if (isDurableResultStorageEnabled() && getDurableStorageState().error) current().suspend?.("storage_failed");
        else current().interrupt(reason);
      });
    };
  }, [recorder, enabled, reason]);
}
