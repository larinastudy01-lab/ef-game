import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getResultSyncAccountId, getResultSyncState, RESULT_SYNC_EVENT, retryResultStorage } from "../utils/resultSync";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";

// Keep normal saves mounted. A confirmed local storage failure stops the game;
// the runtime retains exact write jobs and completion closures for safe retry.
export default function ResultStorageBoundary({ children }) {
  const [state, setState] = useState(getResultSyncState);
  const location = useLocation();
  const [storagePause, setStoragePause] = useState(null);
  const view = useRef({ key: location.key, ownerId: null });
  if (view.current.key !== location.key) view.current = { key: location.key, ownerId: null };
  const ownerId = getResultSyncAccountId();
  if (!view.current.ownerId && state.initialized && ownerId && !state.unsafeToContinue) view.current.ownerId = ownerId;
  useEffect(() => {
    const update = () => setState(getResultSyncState());
    window.addEventListener(RESULT_SYNC_EVENT, update);
    return () => window.removeEventListener(RESULT_SYNC_EVENT, update);
  }, []);
  useEffect(() => {
    if (state.storageError && /^\/(?:test-|training-)/.test(location.pathname)) setStoragePause(location.key);
  }, [state.storageError, location.key, location.pathname]);
  const guarded = /^\/(?:test-|training-|result-|game-menu|mode-select)/.test(location.pathname);
  const accountChanged = view.current.ownerId && view.current.ownerId !== ownerId;
  const signedOut = state.initialized && !state.signedIn;
  const paused = storagePause === location.key || (state.storageError && /^\/(?:test-|training-)/.test(location.pathname));
  const blocked = !isTemporaryGameTesting() && guarded && (paused || state.durabilityPending || state.unsafeToContinue || accountChanged || signedOut);
  return <>
    <div style={{ display: blocked ? "none" : "contents" }} aria-hidden={blocked || undefined}>{paused ? null : children}</div>
    {blocked && <div role="alertdialog" aria-modal="true" aria-label="紀錄保存狀態"
      style={{ position: "fixed", inset: 0, zIndex: 21000, background: "#fff8ee", display: "grid", placeContent: "center", padding: 24 }}>
      <p>{state.storageError ? "目前無法完成紀錄保存，請暫停測驗並聯絡管理者。" : accountChanged || signedOut ? "帳號已變更，請重新選擇孩童。"
        : paused && !state.durabilityPending && !state.pendingWrites ? "紀錄已保留。這一局已因儲存異常停止，請返回地圖重新開始。" : "正在保存紀錄，請稍候。"}</p>
      {state.storageError && <button type="button" onClick={() => void retryResultStorage()}>重試儲存</button>}
      {!state.storageError && (accountChanged || signedOut) && <Link to="/child-select">重新選擇孩童</Link>}
      {paused && !state.storageError && !state.durabilityPending && !state.pendingWrites && !accountChanged && !signedOut && <Link to={location.pathname.startsWith("/test-") ? "/test-map" : "/game-menu"}>返回地圖</Link>}
    </div>}
  </>;
}
