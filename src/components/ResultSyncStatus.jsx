import { useEffect, useState } from "react";
import { getResultSyncState, RESULT_SYNC_EVENT, retryResultStorage, retryPendingResults, startResultSync } from "../utils/resultSync";
import { getStorageDiagnostics } from "../utils/storageDiagnostics";

export default function ResultSyncStatus({ quiet = false }) {
  const [state, setState] = useState(getResultSyncState);
  const [retrying, setRetrying] = useState(false);
  const [diagnostic, setDiagnostic] = useState(null);
  const [dismissed, setDismissed] = useState(null);
  const noticeKey = [state.storageError, state.syncErrorCode, state.permanentFailed, state.retryExhausted, state.unexpectedFailed,
    state.pending, state.recommendationPending, state.lastConfirmedAt].join(":");
  useEffect(() => {
    if (state.storageError || state.pending || state.active || state.recommendationPending || !state.lastConfirmedAt) return;
    const timer = setTimeout(() => setDismissed(noticeKey), 6000);
    return () => clearTimeout(timer);
  }, [noticeKey, state.storageError, state.pending, state.active, state.recommendationPending, state.lastConfirmedAt]);
  useEffect(() => {
    const refresh = () => setState(getResultSyncState());
    window.addEventListener(RESULT_SYNC_EVENT, refresh);
    const stop = startResultSync();
    return () => { stop(); window.removeEventListener(RESULT_SYNC_EVENT, refresh); };
  }, []);
  if (quiet && !state.storageError) return null;
  if (dismissed === noticeKey) return null;
  if (!state.storageError && !state.pending && !state.recommendationPending && !state.lastConfirmedAt) return null;
  const storageReason = state.storageErrorKind === "quota" ? "此網站的瀏覽器儲存空間已滿。"
    : state.storageErrorKind === "denied" ? "瀏覽器目前不允許此網站儲存資料。" : "請重試，若持續發生請聯絡管理者。";
  const storageMessage = state.storageErrorSource?.startsWith("cache:")
    ? "測驗原始紀錄已保留，部分本機顯示快取尚未更新。"
    : state.storageErrorSource === "mirrors"
      ? "本機資料尚未完成帳號切換，暫時無法顯示結果。"
      : "本機儲存尚未完成，測驗紀錄可能無法保留。";
  const retry = async () => {
    setRetrying(true);
    try { setState(await (state.storageError ? retryResultStorage() : retryPendingResults())); }
    catch { setState(getResultSyncState()); }
    finally { setRetrying(false); }
  };
  const message = state.storageError
    ? state.storageErrorCode ? (state.storageErrorSource?.startsWith("cache:")
      ? "測驗紀錄已保留，正在更新資料。" : "目前無法完成紀錄保存，請暫停測驗並聯絡管理者。") : storageMessage + storageReason
    : state.syncErrorCode === "SessionExpired" ? "登入已失效，請重新登入。尚未上傳的測驗紀錄仍保留在此瀏覽器。"
    : state.permanentFailed ? "紀錄尚未完成同步，請聯絡管理者協助處理。"
    : state.unexpectedFailed ? "同步程式發生錯誤，紀錄仍保留於此裝置，請聯絡管理者。"
    : state.retryExhausted ? "目前連線不穩，紀錄已暫存於此裝置，請恢復連線後重試。"
    : state.syncing && state.pending ? `同步中：正在上傳 ${state.pending} 筆本機紀錄。`
    : state.syncErrorCode === "DatabaseSyncFailed" ? "目前連線不穩，紀錄已暫存於此裝置，恢復連線後將自動重試。"
    : !state.pending && state.recommendationPending ? "測驗紀錄已同步，推薦資料等待更新。"
    : state.syncErrorCode === "NetworkOffline" ? "目前連線不穩，紀錄已暫存於此裝置，恢復連線後將自動重試。"
    : !state.pending && !state.active && state.lastConfirmedAt ? "紀錄已成功儲存。"
    : !state.online
      ? "目前連線不穩，紀錄已暫存於此裝置，恢復連線後將自動重試。"
      : !state.signedIn
        ? `已保留 ${state.pending} 筆紀錄，登入家長帳號後自動上傳`
      : state.syncing
        ? `正在上傳 ${state.pending} 筆紀錄…`
        : `已暫存，等待同步：本機有 ${state.pending} 筆紀錄待上傳，系統會自動重試`;
  return <div role={state.storageError ? "alert" : "status"} style={{
    position: "fixed", bottom: 12, left: 12, zIndex: 25000, maxWidth: "min(420px, calc(100vw - 24px))",
    maxHeight: "30vh", overflow: "auto",
    padding: "8px 12px", borderRadius: 12, background: state.storageError ? "#fff1f0" : "#fff9e8",
    color: state.storageError ? "#a12622" : "#61431b", boxShadow: "0 2px 10px #0002", fontSize: 14,
  }}><button type="button" aria-label="關閉同步通知" onClick={() => setDismissed(noticeKey)} style={{ float: "right", marginLeft: 8 }}>×</button>
    {message}{state.storageError ? "請勿清除瀏覽器資料，以免遺失尚未上傳的紀錄。" : ""}
    {state.pending > 0 && <small style={{ display: "block" }}>此瀏覽器待同步 {state.pending} 筆；其他裝置的待同步筆數無法得知。</small>}
    {(state.storageError || state.pending || state.recommendationPending) && <button type="button" onClick={retry} disabled={retrying || state.syncing || (!state.storageError && !state.online)}
      style={{ display: "block", marginTop: 8, padding: "4px 10px", cursor: "pointer" }}>{retrying ? "正在重試…" : state.storageError ? "重試儲存" : "重試同步"}</button>}
    {(state.storageError || state.syncErrorCode) && <details><summary>家長儲存說明</summary>
      <p>先保持此頁開啟並恢復網路。若持續失敗，請將下方不含個資的儲存資訊提供給管理者。</p>
      <button type="button" onClick={async () => setDiagnostic(await getStorageDiagnostics())}>查看儲存資訊</button>
      {diagnostic && <pre style={{ whiteSpace: "pre-wrap", maxHeight: 200, overflow: "auto" }}>{JSON.stringify(diagnostic, null, 2)}</pre>}
    </details>}
  </div>;
}
