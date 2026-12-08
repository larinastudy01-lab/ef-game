import { TASK_DISPLAY_NAMES } from "../config/taskDisplayNames";
import { gameLocalStorage as localStorage, gameSessionStorage as sessionStorage } from "../temporaryGameTesting/runtime";
import { queueGameResult, reportResultStorageFailure, reportResultStorageRecovered } from "./resultSync";
import { isTemporaryGameTesting } from "../temporaryGameTesting/runtime";
import { createBehavioralId } from "../analytics/trials/buildBehavioralHierarchy";
import { awardTrainingCoins, calculateCoinReward, normalizeEconomy, COINS_CHANGED_EVENT } from "./economyManager";
import { completeActiveRecommendation } from "../analytics/recommendation/onlineRecommendation";
import { getAttemptKeys, getResultAcquisition, rememberResultAcquisition } from "./resultIdentity";
import { recordAchievementResult } from "./achievementProtocol";
import { recordTrainingStageProgress } from "./trainingStageProgress";
import { afterDurableResultSave, applyDurableResultMirrorAction, isDurableResultStorageEnabled } from "./resultStorageRuntime";
import { getResultSyncAccountId } from "./resultSync";

const savedResultObjects = new WeakMap();

/**
 * src/utils/resultManager.js
 *
 * 統一 test / training result 資料格式。
 * 目標：讓 ResultPage_CH / ResultPage_PA / ResultPage_DC / AI 小助手 / Supabase
 * 都讀同一種結構，不需要每個遊戲各自判斷欄位。
 *
 * 2026 hardening:
 * 1. currentChild / rawResult 全面採用防禦性讀取，避免訪客模式或快取清空時崩潰。
 * 2. 儲存前遞迴清洗 NaN / Infinity / -Infinity，避免 Supabase schema type mismatch。
 * 3. 本機歷史結果依 createdAt / finishedAt / generatedAt 顯式排序後再 slice(0, 200)。
 */

export const RESULT_VERSION = "1.0.0";
export const ALL_RESULTS_KEY = "efGameResults";
export const MAX_LOCAL_RESULTS = 200;

export const GAME_META = {
  SRT: {
    gameId: "SRT",
    gameName: "橡實反應任務",
    abilityType: "inhibition",
    abilityLabel: "抑制控制",
  },
  PM: {
    gameId: "PM",
    gameName: "圖片記憶任務",
    abilityType: "workingMemory",
    abilityLabel: "工作記憶",
  },
  CBT: {
    gameId: "CBT",
    gameName: "石頭記憶任務",
    abilityType: "workingMemory",
    abilityLabel: "工作記憶",
  },
  ARI: {
    gameId: "ARI",
    gameName: TASK_DISPLAY_NAMES.ARI,
    abilityType: "attention",
    abilityLabel: "注意力 / 抑制控制",
  },
  LB: {
    gameId: "LB",
    gameName: "幫助迷路的綿羊奶奶",
    abilityType: "cognitiveFlexibility",
    abilityLabel: "認知彈性",
  },
  DCCS: {
    gameId: "DCCS",
    gameName: "規則分類任務",
    abilityType: "cognitiveFlexibility",
    abilityLabel: "認知彈性",
  },
};

export const LEGACY_RESULT_KEYS = {
  SRT: { test: "srtTestResult", training: "srtTrainingResult" },
  PM: { test: "pmTestResult", training: "pmTrainingResult" },
  CBT: { test: "cbtTestResult", training: "cbtTrainingResult" },
  ARI: { test: "ariTestResult", training: "ariTrainingResult" },
  LB: { test: "lbTestResult", training: "lbTrainingResult" },
  DCCS: { test: "dccsTestResult", training: "dccsTrainingResult" },
};

const isPlainObject = (value) => {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
};

const safeNumber = (value, fallback = 0) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

const safeArray = (value) => (Array.isArray(value) ? value : []);

const safeObject = (value) => {
  if (!isPlainObject(value)) return {};
  return value;
};

const safeString = (value, fallback = "") => {
  if (value === null || value === undefined) return fallback;
  return String(value);
};

const safeParse = (value, fallback = null) => {
  if (!value || typeof value !== "string") return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const safeDateString = (value, fallback = null) => {
  if (!value) return fallback;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? new Date(time).toISOString() : fallback;
};

const getResultTimestamp = (result) => {
  const candidate =
    result?.createdAt ??
    result?.session?.finishedAt ??
    result?.finishedAt ??
    result?.generatedAt ??
    result?.session?.startedAt ??
    result?.startedAt ??
    result?.timestamp ??
    0;

  const time = new Date(candidate).getTime();
  return Number.isFinite(time) ? time : 0;
};

/**
 * 遞迴清洗資料，避免 NaN / Infinity 污染 JSONB 或 numeric 欄位。
 * - number: 非有限值改為 fallbackNumber，預設 0
 * - array/object: 深層遞迴清洗
 * - Date: 轉 ISO 字串
 * - function / symbol / undefined: 移除或轉 null，避免 JSON.stringify 遺失造成結構不一致
 */
export const sanitizeForStorage = (value, fallbackNumber = 0) => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : fallbackNumber;
  }

  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isFinite(time) ? value.toISOString() : null;
  }

  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForStorage(item, fallbackNumber));
  }

  if (isPlainObject(value)) {
    return Object.entries(value).reduce((acc, [key, item]) => {
      if (
        typeof item === "undefined" ||
        typeof item === "function" ||
        typeof item === "symbol"
      ) {
        acc[key] = null;
        return acc;
      }

      acc[key] = sanitizeForStorage(item, fallbackNumber);
      return acc;
    }, {});
  }

  if (typeof value === "bigint") {
    return safeNumber(value, fallbackNumber);
  }

  if (
    typeof value === "undefined" ||
    typeof value === "function" ||
    typeof value === "symbol"
  ) {
    return null;
  }

  return value;
};

export const getCurrentChild = () => {
  if (typeof window === "undefined") return null;
  const parsedChild = safeParse(localStorage?.getItem("currentChild"), null);
  return isPlainObject(parsedChild) ? parsedChild : null;
};

export const createResultId = ({ gameId, mode, childId } = {}) => {
  const prefix = [childId || "guest", gameId || "GAME", mode || "test"].join("_");
  return `${prefix}_${Date.now()}_${createBehavioralId()}`;
};

export const getLegacyResultKey = (gameId, mode = "test") => {
  const normalizedGameId = safeString(gameId, "game");

  return (
    LEGACY_RESULT_KEYS?.[normalizedGameId]?.[mode] ||
    `${normalizedGameId.toLowerCase()}${
      mode === "training" ? "Training" : "Test"
    }Result`
  );
};

export const getChildScopedResultKey = (gameId, mode = "test", childId = null) => {
  const safeGameId = safeString(gameId, "UNKNOWN");
  const safeMode = safeString(mode, "test");
  const safeChildId = safeString(childId || "unassigned", "unassigned");

  return `result:${safeChildId}:${safeGameId}:${safeMode}`;
};

const normalizeVisibleRoles = (visibleRoles) => {
  const roles = safeArray(visibleRoles).filter(Boolean);
  return roles.length > 0 ? roles : ["child", "parent"];
};

const normalizeTrials = (raw) => {
  return safeArray(
    raw?.trials ??
      raw?.trialLogs ??
      raw?.records ??
      raw?.logs ??
      raw?.history ??
      raw?.rounds
  );
};

/**
 * 將各遊戲舊格式轉成統一格式。
 * rawResult 仍會完整保留，避免舊 ResultPage 需要的欄位遺失。
 */
export const normalizeGameResult = ({
  rawResult = {},
  gameId,
  mode = "test",
  difficulty = null,
  child = null,
  route = null,
  visibleRoles = ["child", "parent"],
} = {}) => {
  const raw = safeObject(rawResult);
  const currentChild = isPlainObject(child) ? child : getCurrentChild() || {};

  const normalizedGameId =
    gameId ??
    raw?.gameId ??
    raw?.taskCode ??
    raw?.gameCode ??
    raw?.taskName ??
    "UNKNOWN";

  const meta = GAME_META?.[normalizedGameId] || {
    gameId: normalizedGameId,
    gameName: raw?.gameName ?? raw?.taskName ?? normalizedGameId,
    abilityType: raw?.abilityType ?? "unknown",
    abilityLabel: raw?.abilityLabel ?? "未分類",
  };

  const trials = normalizeTrials(raw);

  const totalTrials = safeNumber(
    raw?.totalTrials ?? raw?.totalQuestions ?? raw?.trialCount ?? trials.length,
    trials.length
  );

  const correctCount = safeNumber(
    raw?.correctCount ??
      raw?.correct ??
      raw?.performance?.correctCount ??
      trials.filter((trial) => trial?.correct || trial?.isCorrect).length,
    0
  );

  const errorCount = safeNumber(
    raw?.errorCount ??
      raw?.totalErrors ??
      raw?.errorAnalysis?.totalErrors ??
      Math.max(totalTrials - correctCount, 0),
    0
  );

  const accuracy =
    raw?.accuracyPercent ??
    raw?.accuracy ??
    raw?.performance?.accuracy ??
    (totalTrials > 0 ? Math.round((correctCount / totalTrials) * 100) : 0);

  const avgReactionTime =
    raw?.avgReactionTime ??
    raw?.avgRt ??
    raw?.averageReactionTime ??
    raw?.averageRt ??
    raw?.scoring?.avgReactionTime ??
    raw?.performance?.avgReactionTime ??
    raw?.performance?.avgRt ??
    0;

  const createdAt = safeDateString(
    raw?.createdAt ?? raw?.generatedAt ?? raw?.finishedAt ?? raw?.endTime,
    new Date().toISOString()
  );

  const startedAt = safeDateString(raw?.startedAt ?? raw?.startTime, null);

  const finishedAt = safeDateString(
    raw?.finishedAt ?? raw?.endTime ?? raw?.generatedAt ?? raw?.createdAt,
    createdAt
  );

  const normalized = {
    schemaVersion: RESULT_VERSION,
    createdAt,

    resultId:
      raw?.resultId ||
      createResultId({
        gameId: meta?.gameId,
        mode: raw?.mode || mode,
        childId: currentChild?.childId || currentChild?.id || raw?.childId,
      }),

    child: {
      childId: currentChild?.childId || currentChild?.id || raw?.childId || null,
      name: currentChild?.name || currentChild?.nickname || raw?.childName || "",
      age: raw?.childAge ?? currentChild?.age ?? null,
      gender: currentChild?.gender || raw?.childGender || null,
    },

    game: {
      gameId: meta?.gameId || normalizedGameId,
      gameName: raw?.gameName || meta?.gameName || normalizedGameId,
      abilityType: raw?.abilityType || meta?.abilityType || "unknown",
      abilityLabel: raw?.abilityLabel || meta?.abilityLabel || "未分類",
    },

    session: {
      mode: raw?.mode || mode,
      status: raw?.status === "aborted" ? "interrupted"
        : ["in_progress", "interrupted", "abandoned"].includes(raw?.status) ? raw.status : "completed",
      difficulty: raw?.difficulty || difficulty || "default",
      startedAt,
      finishedAt: raw?.status === "in_progress" ? null : finishedAt,
      totalPlayTime: safeNumber(
        raw?.totalPlayTime ?? raw?.duration ?? raw?.playTime,
        0
      ),
      route,
    },

    summary: {
      score: safeNumber(
        raw?.score ?? raw?.finalScore ?? raw?.performance?.score ?? raw?.scoring?.score,
        0
      ),
      stars: safeNumber(
        raw?.stars ?? raw?.performance?.stars ?? raw?.scoring?.stars,
        0
      ),
      accuracy: safeNumber(accuracy, 0),
      avgReactionTime: safeNumber(avgReactionTime, 0),
      totalTrials: safeNumber(totalTrials, 0),
      correctCount: safeNumber(correctCount, 0),
      errorCount: safeNumber(errorCount, 0),
      performanceLevel:
        raw?.performanceLevel || raw?.performance?.performanceLevel || raw?.level || null,
    },

    metrics: {
      ...(normalizedGameId === "DCCS" ? {
        protocolVersion: raw.protocolVersion ?? null,
        timeoutCount: raw.timeoutCount ?? null,
        protocol: raw.protocol ?? null,
        promptCount: raw.promptCount ?? null,
        promptEvents: Array.isArray(raw.promptEvents) ? raw.promptEvents : null,
        answerTimeLimitMs: raw.protocol?.answerTimeLimitMs ?? null,
        reverseRuleTrials: raw.reverseRuleTrials ?? null,
        windEvents: Array.isArray(raw.windEvents) ? raw.windEvents : null,
      } : {}),
      ...(normalizedGameId === "ARI" ? {
        protocolVersion: raw.protocolVersion ?? null,
        promptCount: raw.promptCount ?? null,
        idleHintCount: raw.idleHintCount ?? null,
        consecutiveErrorHintCount: raw.consecutiveErrorHintCount ?? null,
        replayCount: raw.replayCount ?? null,
        promptEvents: Array.isArray(raw.promptEvents) ? raw.promptEvents : null,
        replayEvents: Array.isArray(raw.replayEvents) ? raw.replayEvents : null,
        answerTimeLimit: raw.protocol?.answerTimeLimit ?? null,
        interference: raw.protocol?.interference ?? null,
      } : {}),
      ...(normalizedGameId === "LB" ? {
        ...safeObject(raw.metrics),
        protocolVersion: raw.protocolVersion ?? null,
        promptCount: raw.promptCount ?? null,
        idleHintCount: raw.idleHintCount ?? null,
        ruleErrorHintCount: raw.ruleErrorHintCount ?? null,
        promptEvents: Array.isArray(raw.promptEvents) ? raw.promptEvents : null,
        answerTimeLimit: raw.config?.answerTimeLimit ?? raw.protocol?.answerTimeLimit ?? null,
      } : {}),
      ...(normalizedGameId === "SRT" ? {
        ...safeObject(raw.metrics),
        rtStd: raw.rtStd ?? raw.scoring?.summary?.rtStd ?? null,
        rtCV: raw.rtCV ?? raw.scoring?.summary?.rtCV ?? null,
        promptCount: raw.promptCount ?? raw.scoring?.summary?.promptCount ?? null,
        longAttentionMetrics: raw.longAttentionMetrics ?? raw.scoring?.summary?.longAttentionMetrics ?? null,
        protocol: raw.protocol ?? null,
      } : {}),
      ...(normalizedGameId === "CBT" ? {
        ...safeObject(raw.metrics),
        promptCount: raw.promptCount ?? raw.scoring?.summary?.promptCount ?? null,
        earlyClickCount: raw.earlyClickCount ?? raw.scoring?.summary?.earlyClickCount ?? null,
        promptEvents: safeArray(raw.promptEvents),
        earlyClickEvents: safeArray(raw.earlyClickEvents),
        protocol: raw.protocol ?? null,
      } : {}),
      reactionTimes: safeArray(raw?.reactionTimes),
      ...(normalizedGameId === "PM" ? {
        ...safeObject(raw.scoring?.summary),
        ...safeObject(raw.metrics),
        protocolVersion: raw.protocolVersion ?? null,
        stimulusPolicy: raw.stimulusPolicy ?? null,
        promptCount: raw.promptCount ?? raw.scoring?.summary?.promptCount ?? null,
        possibleConfusionCount: raw.possibleConfusionCount ?? raw.scoring?.summary?.possibleConfusionCount ?? null,
      } : {}),
      errorTypes: safeObject(
        raw?.errorTypes ?? raw?.errorAnalysis?.errorTypes ?? raw?.scoring?.errorTypes
      ),
      fatigueLevel: raw?.fatigueLevel || raw?.aiAnalysis?.fatigueLevel || null,
      recommendedDifficulty:
        raw?.recommendedDifficulty || raw?.aiSummary?.recommendedDifficulty || null,
      abilityScores: safeObject(raw?.abilityScores ?? raw?.radarScores ?? raw?.radar),
    },

    ai: {
      parentSummary:
        raw?.parentSummary ||
        raw?.performance?.parentSummary ||
        raw?.aiAnalysis?.parentSummary ||
        "",
      suggestedAction:
        raw?.suggestedAction ||
        raw?.performance?.suggestedAction ||
        raw?.aiAnalysis?.suggestedAction ||
        "",
      aiSummary: raw?.aiSummary || raw?.aiAnalysis || null,
      warningLevel: raw?.warningLevel || raw?.errorAnalysis?.warningLevel || null,
    },

    visibility: {
      visibleRoles: normalizeVisibleRoles(
        raw?.visibleRoles || raw?.visibleResultRoles || visibleRoles
      ),
      hideMedicalResult: raw?.hideMedicalResult ?? true,
    },

    behavioral: {
      sessionId: raw?.behavioral?.sessionId || createBehavioralId(),
      taskSessionId: raw?.behavioral?.taskSessionId || createBehavioralId(),
      trialIds: trials.map((_, index) => raw?.behavioral?.trialIds?.[index] || createBehavioralId()),
    },

    trials,
    rawResult: raw,
  };

  return sanitizeForStorage(normalized);
};

export const saveUnifiedResult = ({
  rawResult = {},
  gameId,
  mode = "test",
  difficulty = null,
  child = null,
  route = null,
  visibleRoles = ["child", "parent"],
  saveLegacy = true,
  acquisition = null,
} = {}) => {
  if (isDurableResultStorageEnabled()) {
    const identity = acquisition?.current || acquisition || getResultAcquisition(rawResult.resultId);
    if (identity) {
      if (identity.complete) rawResult = identity.complete(rawResult);
      child = identity.child;
      rawResult = { ...rawResult, syncOwnerId: identity.ownerId, childId: child?.childId || child?.id || rawResult.childId };
    }
  }
  const normalized = normalizeGameResult({
    rawResult,
    gameId,
    mode,
    difficulty,
    child,
    route,
    visibleRoles,
  });

  if (typeof window === "undefined" || isTemporaryGameTesting()) return normalized;
  if (isDurableResultStorageEnabled() && normalized.rawResult.syncOwnerId === undefined) {
    normalized.rawResult = { ...normalized.rawResult, syncOwnerId: getResultSyncAccountId() };
  }
  if (isDurableResultStorageEnabled() && acquisition) {
    const identity = acquisition.current || acquisition;
    identity.recommendation = getResultAcquisition(normalized.resultId)?.recommendation || identity.recommendation;
    rememberResultAcquisition(normalized.resultId, identity);
  }

  const legacyKey = getLegacyResultKey(
    normalized?.game?.gameId,
    normalized?.session?.mode
  );

  const childScopedLatestKey = getChildScopedResultKey(
    normalized?.game?.gameId,
    normalized?.session?.mode || mode,
    normalized?.child?.childId
  );

  const unifiedLatestKey = `result:${normalized?.game?.gameId || "UNKNOWN"}:${
    normalized?.session?.mode || mode
  }`;

  const saveDisplayCache = (syncUpdate) => {
    if (syncUpdate) {
      normalized.syncStatus = syncUpdate.syncStatus;
      normalized.syncState = syncUpdate.syncState;
      normalized.rawResult = { ...normalized.rawResult, syncStatus: syncUpdate.syncStatus };
    }
    recordTrainingStageProgress(normalized);
    const serialized = JSON.stringify(normalized);
    // Retrying a display cache never queues another acquisition or awards a reward.
    // Read current history again so a delayed retry cannot replace newer results.
    for (const storage of [localStorage, sessionStorage]) {
      for (const key of [unifiedLatestKey, childScopedLatestKey]) {
        const current = safeParse(storage?.getItem(key));
        if (!current || getResultTimestamp(current) <= getResultTimestamp(normalized)) {
          storage?.setItem(key, serialized);
        }
      }
    }
    if (saveLegacy) {
      const current = safeParse(localStorage?.getItem(legacyKey));
      if (!current || getResultTimestamp(current) <= getResultTimestamp(normalized)) {
        localStorage?.setItem(legacyKey, JSON.stringify(normalized.rawResult));
      }
    }
    const history = safeArray(safeParse(localStorage?.getItem(ALL_RESULTS_KEY), []));
    const seen = new Set();
    const nextResults = [normalized, ...history]
      .filter((item) => item?.resultId)
      .filter((item) => { if (seen.has(item.resultId)) return false; seen.add(item.resultId); return true; })
      .sort((a, b) => getResultTimestamp(b) - getResultTimestamp(a))
      .slice(0, MAX_LOCAL_RESULTS);
    localStorage?.setItem(ALL_RESULTS_KEY, JSON.stringify(nextResults));
  };

  let queued = false;
  let queueAttempted = false;
  let completionEffectsApplied = false;
  const finishLocalSave = (syncUpdate, durableReward) => {
    if (!completionEffectsApplied) {
      if (normalized.session.mode === "training" && normalized.session.status === "completed"
          && normalized.rawResult.completed !== false) {
        try {
          const achievement = recordAchievementResult(normalized);
          normalized.achievement = achievement;
          normalized.rawResult = { ...normalized.rawResult, achievementEligibility: achievement };
        } catch (error) {
          console.warn("徽章進度暫存失敗，訓練結果仍會保存：", error);
        }
      }
      const safeRawResult = sanitizeForStorage({
        ...normalized.rawResult, resultId: normalized.resultId, behavioral: normalized.behavioral,
      });
      normalized.rawResult = safeRawResult;

      if (normalized?.session?.mode === "training" && normalized.session.status === "completed"
          && normalized.rawResult.completed !== false) {
        const reward = durableReward || awardTrainingCoins({
          resultId: normalized.resultId,
          stars: normalized.summary?.stars,
          difficulty: normalized.session?.difficulty,
          childId: normalized.child?.childId || "default",
        });
        normalized.reward = {
          coins: reward.awarded ? reward.amount : 0,
          coinBalance: reward.economy?.coins || 0,
          awarded: reward.awarded,
        };
      }

      completionEffectsApplied = true;
    }
    if (!isDurableResultStorageEnabled() && normalized?.session?.mode === "training") {
      completeActiveRecommendation(normalized).catch((recommendationError) => {
        console.warn("Adaptive recommendation outcome sync failed:", recommendationError);
      });
    }
    saveDisplayCache(syncUpdate);
  };
  try {
    const allResults = safeArray(
      safeParse(localStorage?.getItem(ALL_RESULTS_KEY), [])
    );
    const attemptKeys = new Set(getAttemptKeys(rawResult));
    const sameScope = (item) => item?.game?.gameId === normalized.game.gameId
      && item?.session?.mode === normalized.session.mode
      && String(item?.child?.childId) === String(normalized.child.childId);
    const cached = isPlainObject(rawResult) ? savedResultObjects.get(rawResult) : null;
    const previous = cached && sameScope(cached) ? cached : allResults.find((item) =>
      sameScope(item) && getAttemptKeys(item).some((key) => attemptKeys.has(key))
    );
    if (previous) {
      normalized.resultId = previous.resultId;
      normalized.behavioral = {
        ...normalized.behavioral,
        ...previous.behavioral,
        trialIds: normalized.trials.map((_, index) => previous.behavioral?.trialIds?.[index] || normalized.behavioral.trialIds[index]),
      };
    }
    if (isPlainObject(rawResult)) savedResultObjects.set(rawResult, normalized);
    // The research acquisition must be durable before any reward or progress.
    normalized.syncStatus = "pending";
    normalized.rawResult = { ...normalized.rawResult, resultId: normalized.resultId,
      behavioral: normalized.behavioral, syncStatus: "pending" };
    queueAttempted = true;
    const capturedOwner = isDurableResultStorageEnabled() ? normalized.rawResult.syncOwnerId : null;
    if (isDurableResultStorageEnabled()) queueGameResult(normalized, { recommendation: getResultAcquisition(normalized.resultId)?.recommendation });
    else queueGameResult(normalized);
    queued = true;

    if (isDurableResultStorageEnabled()) {
      afterDurableResultSave(async () => {
        // The acquisition is durable even if its UI was closed by sign-out.
        // Optional display/reward effects must never execute in the next owner.
        if (!capturedOwner || capturedOwner !== getResultSyncAccountId()) return;
        let durableReward;
        if (normalized.session.mode === "training" && normalized.session.status === "completed" && normalized.rawResult.completed !== false) {
          const childId = normalized.child.childId;
          const amount = calculateCoinReward({ stars: normalized.summary.stars, difficulty: normalized.session.difficulty });
          const action = await applyDurableResultMirrorAction({ ownerId: capturedOwner, childId, resultId: normalized.resultId,
            key: "ef_economy_" + childId,
            update(previous) {
              const current = normalizeEconomy(previous);
              const awarded = !current.rewardedResults.includes(normalized.resultId);
              return { awarded, amount: awarded ? amount : 0, value: awarded ? normalizeEconomy({ ...current,
                coins: current.coins + amount, rewardedResults: [...current.rewardedResults, normalized.resultId] }) : current };
            } });
          durableReward = { awarded: action.applied && action.awarded, amount: action.amount || 0, economy: normalizeEconomy(action.value) };
          window.dispatchEvent(new CustomEvent(COINS_CHANGED_EVENT, { detail: durableReward.economy }));
        }
        finishLocalSave(undefined, durableReward);
        reportResultStorageRecovered(`cache:${normalized.resultId}`);
      });
      return normalized;
    }

    finishLocalSave();
    reportResultStorageRecovered(`cache:${normalized.resultId}`);
  } catch (error) {
    console.warn("統一結果資料儲存失敗：", error);
    if (queued) reportResultStorageFailure(error, { source: `cache:${normalized.resultId}`,
      retry: completionEffectsApplied ? saveDisplayCache : finishLocalSave });
    else if (queueAttempted) {
      // A queue-only retry would skip the completion pipeline (history,
      // achievements and reward). Resume the same acquisition after storage
      // recovers; its persisted IDs keep reward and upload retries idempotent.
      reportResultStorageFailure(error, { source: `outbox:${normalized.resultId}`,
        retry: () => saveUnifiedResult({ rawResult: normalized.rawResult,
          gameId, mode, difficulty, child, route, visibleRoles, saveLegacy }) });
    }
    else if (!queueAttempted) reportResultStorageFailure(error, { source: "read" });
    if (!queued) throw error;
  }

  return normalized;
};

export const getUnifiedResult = ({ gameId, mode = "test", childId = null, fallback = null } = {}) => {
  if (typeof window === "undefined") return fallback;

  const key = `result:${gameId}:${mode}`;
  const currentChild = getCurrentChild();
  const resolvedChildId = childId || currentChild?.childId || currentChild?.id || null;
  const childKey = resolvedChildId
    ? getChildScopedResultKey(gameId, mode, resolvedChildId)
    : null;

  const result =
    (childKey ? safeParse(sessionStorage?.getItem(childKey), null) : null) ||
    (childKey ? safeParse(localStorage?.getItem(childKey), null) : null) ||
    safeParse(sessionStorage?.getItem(key), null) ||
    safeParse(localStorage?.getItem(key), fallback);

  return sanitizeForStorage(result);
};

export const getAllUnifiedResults = () => {
  if (typeof window === "undefined") return [];

  return safeArray(safeParse(localStorage?.getItem(ALL_RESULTS_KEY), []))
    .map((item) => sanitizeForStorage(item))
    .filter((item) => item?.resultId)
    .sort((a, b) => getResultTimestamp(b) - getResultTimestamp(a))
    .slice(0, MAX_LOCAL_RESULTS);
};

export const getResultsByChild = (childId) => {
  if (!childId) return [];

  return getAllUnifiedResults().filter((result) => {
    return result?.child?.childId === childId;
  });
};

export const getResultsByGame = (gameId, mode = null) => {
  if (!gameId) return [];

  return getAllUnifiedResults().filter((result) => {
    const sameGame = result?.game?.gameId === gameId;
    const sameMode = mode ? result?.session?.mode === mode : true;
    return sameGame && sameMode;
  });
};
