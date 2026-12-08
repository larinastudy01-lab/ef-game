import { gameLocalStorage as localStorage } from "../temporaryGameTesting/runtime";
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { assertResultStorageCapacity, getResultSyncState, RESULT_SYNC_EVENT, retryResultStorage } from "../utils/resultSync";
import { getResultsByChild } from "../utils/resultManager";
import { readTrainingStageProgress } from "../utils/trainingStageProgress";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";

export function isTrainingStageAccessible(location, storage = localStorage) {
  const stageId = new URLSearchParams(location.search || "").get("stage") || location.state?.trainingStageId;
  if (!stageId) return true; // Standalone practice cannot advance a map stage.
  let child;
  try { child = JSON.parse(storage.getItem("currentChild") || "null"); } catch { return false; }
  const childId = child?.childId || child?.id;
  if (!childId) return false;
  const taskByPath = { "/training-srt": "srt", "/training-ari": "ari", "/training-picture-memory": "pm",
    "/training-cbt": "cbt", "/training-dccs": "dccs", "/training-linking-balloons": "lb" };
  const level = Number(new URLSearchParams(location.search || "").get("level") || location.state?.trainingLevel);
  const requestedDifficulty = new URLSearchParams(location.search || "").get("difficulty") || location.state?.difficulty;
  if (requestedDifficulty && requestedDifficulty !== ["beginner", "easy", "medium", "hard", "expert"][level - 1]) return false;
  const sessionId = storage.getItem(`ef_game_training_menu_session:${childId}`);
  let plan;
  try { plan = JSON.parse(storage.getItem(`ef_training_plan_v1:${childId}:${sessionId}`) || "null"); } catch { return false; }
  const stages = Object.entries(plan || {}).sort(([a], [b]) => Number(a) - Number(b)).map(([, stage]) => stage);
  const index = stages.findIndex((stage) => stage.stageId === stageId && stage.id === taskByPath[location.pathname] && Number(stage.level) === level);
  if (index < 0) return false;
  const history = getResultsByChild(childId);
  return stages.slice(0, index).every((stage) => readTrainingStageProgress(childId, stage.stageId, history)?.completed);
}

export default function TrainingAccessRoute({ children }) {
  const location = useLocation();
  const [state, setState] = useState(getResultSyncState);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    const refresh = () => setState(getResultSyncState());
    window.addEventListener(RESULT_SYNC_EVENT, refresh);
    if (!isTemporaryGameTesting()) { try { Promise.resolve(assertResultStorageCapacity()).catch(refresh); } catch { refresh(); } }
    return () => window.removeEventListener(RESULT_SYNC_EVENT, refresh);
  }, []);
  if (isTemporaryGameTesting()) return children;
  const allowed = isTrainingStageAccessible(location);
  const blocked = state.unsafeToContinue;
  const retry = async () => { setRetrying(true); try { setState(await retryResultStorage()); } finally { setRetrying(false); } };
  if (!allowed) return <main role="alert">請由訓練地圖進入目前開放的關卡。<a href="./game-menu">回到地圖</a></main>;
  // Keep the game mounted: an unsaved result may still live in its retry closure.
  return <>{children}{blocked && <div role="alertdialog" aria-modal="true" aria-label="請家長協助儲存"
    style={{ position: "fixed", inset: 0, zIndex: 20000, background: "#fff8eeF5", display: "grid", placeContent: "center", padding: 24 }}>
    <p>請家長先協助儲存紀錄，再繼續遊戲。請勿關閉頁面或清除瀏覽器資料。</p>
    <button onClick={retry} disabled={retrying}>{retrying ? "正在重試…" : "重試儲存"}</button>
  </div>}</>;
}
