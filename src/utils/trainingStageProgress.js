import { gameLocalStorage as localStorage } from "../temporaryGameTesting/runtime";
// Compact progress is a projection of a durably queued result, never a second
// copy of its trials. Old unscoped progress is retained for recovery only.
export const TRAINING_PROGRESS_PREFIX = "ef_training_progress_v1:";
export const TRAINING_PROGRESS_EVENT = "ef-training-progress";
const levels = ["beginner", "easy", "medium", "hard", "expert"];
const parse = (value) => { try { return JSON.parse(value); } catch { return null; } };
const keyFor = (childId, stageId) => `${TRAINING_PROGRESS_PREFIX}${encodeURIComponent(childId)}:${encodeURIComponent(stageId)}`;

export function trainingProgressFromResult(result) {
  const raw = result?.rawResult || {};
  const childId = result?.child?.childId;
  const stageId = raw.trainingStageId || raw.stageId || raw.achievementAssignment?.stageId;
  if (!childId || !stageId || result?.session?.mode !== "training"
      || result.session.status !== "completed" || raw.completed === false) return null;
  return { childId: String(childId), stageId, gameId: result.game.gameId, resultId: result.resultId,
    difficulty: result.session.difficulty, level: Number(raw.trainingLevel) || 1,
    stars: Math.max(0, Math.min(3, Math.round(Number(result.summary?.stars) || 0))),
    completed: true, updatedAt: result.createdAt, nextLevel: nextTrainingLevel(result) };
}

export function nextTrainingLevel(result, fallback = 1) {
  const raw = result?.rawResult || {};
  const level = raw.nextDifficultyLevel ?? raw.nextRecommendedDccsLevel
    ?? raw.adaptiveAnalysis?.nextDifficultyLevel;
  if (Number.isFinite(Number(level)) && Number(level) >= 1) return Math.min(5, Math.max(1, Number(level)));
  const name = raw.aiAnalysis?.nextDifficulty || raw.aiAnalysis?.recommendedDifficulty
    || raw.nextRecommendedDifficulty || raw.recommendedDifficulty;
  const index = levels.indexOf(name);
  return index >= 0 ? index + 1 : Math.min(5, Math.max(1, Number(raw.trainingLevel) || fallback));
}

export function recordTrainingStageProgress(result) {
  const progress = trainingProgressFromResult(result);
  if (!progress) return null;
  const key = keyFor(progress.childId, progress.stageId);
  const previous = parse(localStorage.getItem(key));
  // Existing stage writers use the latest attempt, never additive stars.
  if (!previous || previous.updatedAt <= progress.updatedAt) {
    localStorage.setItem(key, JSON.stringify(progress));
  }
  window.dispatchEvent(new Event(TRAINING_PROGRESS_EVENT));
  return progress;
}

export function readTrainingStageProgress(childId, stageId, results = []) {
  if (!childId || !stageId) return null;
  const stored = parse(localStorage.getItem(keyFor(childId, stageId)));
  const candidates = results.map(trainingProgressFromResult).filter((item) =>
    item?.childId === String(childId) && item.stageId === stageId);
  if (stored?.childId === String(childId) && stored.stageId === stageId) candidates.push(stored);
  return candidates.sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0] || null;
}

export function buildTrainingActionCatalog(results, tasks) {
  const latest = [...results].filter((row) => row?.session?.mode === "training"
    && row.session.status === "completed" && row.rawResult?.completed !== false)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return [...new Set(tasks)].map((task_code) => {
    const result = latest.find((row) => row.game?.gameId === task_code);
    const difficulty_level = result ? nextTrainingLevel(result) : 1;
    return { action_id: `${task_code}:L${difficulty_level}`, arm_id: task_code, task_code, difficulty_level,
      ...(task_code === "PM" && result?.rawResult?.nextMemorySpan ? { memory_span: result.rawResult.nextMemorySpan } : {}) };
  });
}
