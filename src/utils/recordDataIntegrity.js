// Read-only transport completeness, independent of trial quality and scoring.
export function recordDataIntegrity(record = {}, recordedTrials = 0) {
  const raw = record.raw || record, payload = raw.payload || {}, result = payload.rawResult || raw.rawResult || {};
  const state = record.syncState || raw.syncState || payload.syncState;
  const evidence = raw.__cloudIntegrity || record.cloudIntegrity;
  const status = result.status || payload.session?.status || raw.status || record.completionStatus || raw.completion_status;
  const reason = result.completionReason || raw.completionReason || result.finishReason || raw.finishReason || null;
  const technical = Boolean(result.audioPlaybackFailure || raw.audioPlaybackFailure || /^(audio_|technical_|storage_)/.test(reason || ""));
  const completed = ["completed", "complete", "finished", "已完成"].includes(status) && result.completed !== false;
  const local = Boolean(raw.__localKey || raw.__localSource || /^(localStorage|sessionStorage|browserStorage)/.test(record.sourceTable || ""));
  const task = record.gameKey || raw.game_id || payload.game?.gameId;
  const mode = record.type || raw.mode || payload.session?.mode;
  // Only ARI's declared fixed formal count; adaptive/time-based tasks keep their rules.
  const planned = task === "ARI" && ["test", "assessment"].includes(mode) ? (result.protocol?.totalTrials ?? raw.protocol?.totalTrials) : null;
  const mismatch = state && (state.expectedTrialCount !== recordedTrials || (state.researchHierarchy === "verified" && state.verifiedTrialCount !== recordedTrials));
  const incomplete = mismatch || (Number.isInteger(planned) && planned !== recordedTrials) || evidence?.status === "missing";
  const verified = !local && state?.gameResult === "saved" && state?.researchHierarchy === "verified" && !mismatch
    && (!evidence || evidence.status === "verified");
  let key, label, tone;
  if (technical) { key = "technical_interruption"; label = "技術性中斷"; tone = "warning"; }
  else if (!completed) { key = "incomplete_session"; label = "未完成評測"; tone = "warning"; }
  else if (incomplete) { key = "missing_records"; label = "雲端資料缺漏／題數待確認"; tone = "error"; }
  else if (local || state?.researchHierarchy === "pending" || state?.gameResult === "pending") { key = "unverified"; label = local ? "本機來源，尚未確認雲端" : "雲端完整性待確認"; tone = "warning"; }
  else if (evidence?.status === "unavailable") { key = "unavailable"; label = "完整性查核暫不可用"; tone = "warning"; }
  else if (verified) { key = "verified"; label = "雲端完整性已確認"; tone = "success"; }
  else { key = "legacy_unknown"; label = "舊版來源待人工確認"; tone = "neutral"; }
  return { key, label, tone, reason, technical, eligibleForFormal: completed && verified && !incomplete && !technical,
    expectedTrials: state?.expectedTrialCount ?? planned ?? null, serverTrials: evidence?.trialCount ?? state?.verifiedTrialCount ?? null,
    checkedAt: evidence?.checkedAt || null };
}
