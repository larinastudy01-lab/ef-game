import { useCallback, useEffect, useRef } from "react";
import { createAriImageRuntime } from "./ariImageRuntime";

export function useAriResources() {
  const runtime = useRef(null), mounted = useRef(true), controller = useRef(null);
  const cancel = useCallback(() => { controller.current?.abort(); }, []);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      cancel();
      // React StrictMode's probe reuses this route; a real exit disposes it.
      void Promise.resolve().then(() => {
        if (!mounted.current) { runtime.current?.dispose(); runtime.current = null; }
      });
    };
  }, [cancel]);
  const prepare = useCallback((sources, root, ready, failed) => {
    cancel();
    const request = new AbortController();
    controller.current = request;
    runtime.current ||= createAriImageRuntime();
    void runtime.current.prepare(sources, { root, signal: request.signal }).then(() => {
      if (!request.signal.aborted && mounted.current) ready();
    }, error => {
      if (!request.signal.aborted && mounted.current) failed(error);
    });
  }, [cancel]);
  return { prepare, cancel };
}
