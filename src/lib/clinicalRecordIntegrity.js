const PAGE = 200;
export async function readClinicalPages(client, table, columns, configure, signal) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE) {
    let query = configure(client.from(table).select(columns)).order("id").range(offset, offset + PAGE - 1);
    if (signal && query.abortSignal) query = query.abortSignal(signal);
    if (query.retry) query = query.retry(false);
    const { data, error } = await query;
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error("Clinical readback is unavailable");
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}
async function related(client, table, columns, key, ids, signal) {
  const rows = [];
  for (let offset = 0; offset < ids.length; offset += 100) rows.push(...await readClinicalPages(client, table, columns,
    query => query.in(key, ids.slice(offset, offset + 100)), signal));
  return rows;
}
export async function verifyClinicalCloudRecords(client, rows, signal) {
  const checkedAt = new Date().toISOString();
  try {
    const sessions = await related(client, "behavioral_sessions", "id,source_result_id,session_status", "source_result_id", rows.map(row => row.id), signal);
    const tasks = await related(client, "behavioral_task_sessions", "id,session_id,task_code,completion_status,total_trials", "session_id", sessions.map(row => row.id), signal);
    const trials = await related(client, "behavioral_trials", "id,task_session_id,source_trial_key", "task_session_id", tasks.map(row => row.id), signal);
    const by = (values, key) => values.reduce((map, row) => { const list = map.get(row[key]) || []; list.push(row); map.set(row[key], list); return map; }, new Map());
    const sessionMap = by(sessions, "source_result_id"), taskMap = by(tasks, "session_id"), trialMap = by(trials, "task_session_id");
    return rows.map(row => {
      const s = sessionMap.get(row.id) || [], t = s.length === 1 ? taskMap.get(s[0].id) || [] : [];
      const raw = t.length === 1 ? trialMap.get(t[0].id) || [] : [];
      const expected = row.payload?.syncState?.expectedTrialCount;
      const expectedIds = row.payload?.behavioral?.trialIds;
      const verified = s.length === 1 && t.length === 1 && t[0].task_code === row.game_id && t[0].total_trials === expected
        && raw.length === expected && new Set(raw.map(item => item.id)).size === raw.length
        && new Set(raw.map(item => item.source_trial_key)).size === raw.length
        && (!Array.isArray(expectedIds) || (expectedIds.length === raw.length && new Set(expectedIds).size === expectedIds.length
          && raw.every(item => expectedIds.includes(item.id))))
        && (row.completion_status !== "completed" || (s[0].session_status === "completed" && t[0].completion_status === "completed"));
      return { ...row, __cloudIntegrity: { status: verified ? "verified" : expected == null ? "legacy_unknown" : "missing", trialCount: raw.length, checkedAt } };
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    return rows.map(row => ({ ...row, __cloudIntegrity: { status: "unavailable", checkedAt } }));
  }
}
