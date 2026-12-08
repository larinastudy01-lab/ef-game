import { readClinicalPages, verifyClinicalCloudRecords } from "./clinicalRecordIntegrity";
function client(tables, denied = false) {
  const calls = [];
  return { calls, from: table => {
    let start = 0, end = 199, key, ids;
    const query = { select: () => query, order: () => query, retry: () => query, abortSignal: () => query,
      in: (k, values) => { key = k; ids = values; return query; }, range: (a,b) => { start=a; end=b; return query; },
      then: resolve => { calls.push({ table, start, end }); return Promise.resolve({ data: (tables[table] || []).filter(row => !key || ids.includes(row[key])).slice(start,end+1), error: denied ? { code: "42501" } : null }).then(resolve); } };
    return query;
  } };
}
test("pagination does not silently truncate at the server page boundary", async () => {
  const c = client({ game_results: Array.from({ length: 1001 }, (_,i) => ({ id:i })) });
  expect(await readClinicalPages(c, "game_results", "*", query => query)).toHaveLength(1001);
  expect(c.calls).toHaveLength(6);
});
test("completed marker cannot replace actual Session/Result/Trial relationship verification", async () => {
  const rows = [{ id:"r", game_id:"ARI", completion_status:"completed", payload:{ syncState:{expectedTrialCount:2} } }];
  const tables = { behavioral_sessions:[{ id:"s",source_result_id:"r",session_status:"completed" }],
    behavioral_task_sessions:[{id:"t",session_id:"s",task_code:"ARI",completion_status:"completed",total_trials:2}],
    behavioral_trials:[{id:"a",task_session_id:"t",source_trial_key:"1"},{id:"b",task_session_id:"t",source_trial_key:"2"}] };
  expect((await verifyClinicalCloudRecords(client(tables),rows))[0].__cloudIntegrity.status).toBe("verified");
  const before = JSON.stringify(rows); tables.behavioral_trials.pop();
  expect((await verifyClinicalCloudRecords(client(tables),rows))[0].__cloudIntegrity.status).toBe("missing");
  expect(JSON.stringify(rows)).toBe(before);
  expect((await verifyClinicalCloudRecords(client(tables,true),rows))[0].__cloudIntegrity.status).toBe("unavailable");
});
