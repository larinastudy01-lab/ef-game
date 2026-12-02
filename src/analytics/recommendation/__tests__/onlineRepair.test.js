import { createOnlineRecommendation, completeActiveRecommendation, readActiveRecommendation } from "../onlineRecommendation";
import { supabase } from "../../../lib/supabaseClient";
jest.mock("../../../lib/supabaseClient", () => ({ supabase: { auth: { getUser: jest.fn() }, from: jest.fn(), rpc: jest.fn() } }));
let rows, requests;
function query(table) {
  let op = "select", payload, id, emptyOnly = false, lo = 0, hi = 999;
  const api = {
    select: () => api, eq: (key, value) => { if (key === "id") id = value; return api; },
    not: () => api, order: () => api, range: (a, b) => { lo = a; hi = b; return api; },
    is: () => { emptyOnly = true; return api; },
    insert: (value) => { op = "insert"; payload = value; return api; },
    update: (value) => { op = "update"; payload = value; return api; },
    single: () => api, maybeSingle: () => api, abortSignal: () => api,
    then: (resolve, reject) => Promise.resolve().then(() => {
      requests.push({ table, op });
      if (table === "patients") return { data: { id: "qa-patient" } };
      if (op === "insert") {
        if (rows.some((row) => row.id === payload.id)) throw new Error("Duplicate decision id");
        const row = { ...payload, actual_outcome: null, actual_reward: null }; rows.push(row); return { data: row };
      }
      if (op === "update") {
        const row = rows.find((row) => row.id === id && (!emptyOnly || row.actual_outcome === null));
        if (row) Object.assign(row, payload);
        return { data: row || null };
      }
      return { data: id ? rows.find((row) => row.id === id) : rows.filter((row) => row.actual_reward !== null).slice(lo, hi + 1) };
    }).then(resolve, reject),
  };
  return api;
}
beforeEach(() => {
  rows = []; requests = []; localStorage.clear(); sessionStorage.clear(); jest.clearAllMocks();
  supabase.auth.getUser.mockResolvedValue({ data: { user: { id: "qa-guardian" } } });
  supabase.rpc.mockResolvedValue({ data: "qa-participant" }); supabase.from.mockImplementation(query);
});
const request = (allowedTasks = ["PM", "CBT", "SRT", "ARI", "LB", "DCCS"]) => ({
  patientId: "qa-patient", allowedTasks, sessionId: "qa-session", results: [],
});
const outcome = (decision, index = 0) => ({
  resultId: `qa-result-${index}`, child: { childId: "qa-patient" }, game: { gameId: decision.selected_action.task_code },
  session: { mode: "training", status: "completed" }, rawResult: { completed: true },
  summary: { accuracy: 80, avgReactionTime: 1000 }, metrics: { reactionTimes: [800, 1200] },
});
test("36 adapter decisions explore selected tasks and persist one outcome each", async () => {
  const chosen = [];
  for (let i = 0; i < 36; i++) {
    const clock = jest.spyOn(Date.prototype, "toISOString").mockReturnValue(`2026-12-02T00:00:${String(i).padStart(2, "0")}.000Z`);
    const decision = await createOnlineRecommendation(request());
    clock.mockRestore(); chosen.push(decision.selected_action.task_code);
    await completeActiveRecommendation(outcome(decision, i), decision);
  }
  expect(new Set(chosen.slice(0, 6)).size).toBe(6);
  expect(rows).toHaveLength(36);
  expect(rows.every((row) => row.actual_reward >= 0 && row.actual_reward <= 1)).toBe(true);
});
test("20 simultaneous requests return the same persisted decision", async () => {
  const decisions = await Promise.all(Array.from({ length: 20 }, () => createOnlineRecommendation(request())));
  expect(new Set(decisions.map((row) => row.recommendation_id)).size).toBe(1);
  expect(rows).toHaveLength(1);
});
test("cache cannot return an excluded task or another session", async () => {
  const first = await createOnlineRecommendation(request(["PM"]));
  const second = await createOnlineRecommendation({ ...request(["ARI"]), sessionId: "new-session" });
  expect(first.selected_action.task_code).toBe("PM"); expect(second.selected_action.task_code).toBe("ARI");
});
test("cache still requires an authenticated patient", async () => {
  await createOnlineRecommendation(request());
  supabase.auth.getUser.mockResolvedValue({ data: { user: null } });
  await expect(createOnlineRecommendation(request())).rejects.toMatchObject({ code: "RECOMMENDATION_AUTH_REQUIRED" });
});
test("lost-response retry is idempotent and rejects a different attempt", async () => {
  const decision = await createOnlineRecommendation(request()); const result = outcome(decision);
  await completeActiveRecommendation(result, decision);
  expect(readActiveRecommendation("qa-patient")).toBeNull();
  await completeActiveRecommendation(result, decision);
  expect(rows).toHaveLength(1);
  await expect(completeActiveRecommendation(outcome(decision, 99), decision)).rejects.toThrow("different attempt");
});
test("interrupted result cannot change reward or clear an active decision", async () => {
  const decision = await createOnlineRecommendation(request()); const result = outcome(decision);
  result.session.status = "interrupted";
  expect(await completeActiveRecommendation(result)).toBeNull(); expect(rows[0].actual_reward).toBeNull();
  expect(readActiveRecommendation("qa-patient")).not.toBeNull();
});
test("pulls include history after the first 1000 decisions", async () => {
  rows = Array.from({ length: 1001 }, (_, i) => ({ id: `old-${i}`, actual_reward: .8,
    selected_action: { arm_id: "PM", task_code: "PM", difficulty_level: 1 } }));
  const decision = await createOnlineRecommendation(request(["PM", "CBT"]));
  expect(decision.selected_action.task_code).toBe("CBT");
  expect(requests.filter((item) => item.table === "recommendation_decisions" && item.op === "select")).toHaveLength(2);
});

test("replaying a different stage cannot consume the next stage's recommendation", async () => {
  const decision = await createOnlineRecommendation({ ...request(), stageId: "next-stage" });
  const result = outcome(decision); result.rawResult.stageId = "previous-stage";
  expect(await completeActiveRecommendation(result)).toBeNull();
  expect(rows[0].actual_reward).toBeNull();
});
