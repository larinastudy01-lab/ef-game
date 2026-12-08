import { resetVerifiedAccess, observeVerifiedAuth } from "../lib/accessVerification";
import React, { act } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ClinicianDashboard from "./ClinicianDashboard";
import { supabase } from "../lib/supabaseClient";

jest.mock("../lib/supabaseClient", () => ({ supabase: { auth: { getSession: jest.fn(), getUser: jest.fn(), onAuthStateChange: jest.fn(), signOut: jest.fn() }, from: jest.fn() } }));
let owner, authCallback, saveNote;
const patientRows = [{ id: "p1", nickname: "個案甲" }, { id: "p2", nickname: "個案乙" }];
const gameRows = ["SRT", "PM", "CBT", "ARI", "DCCS", "LB"].map((game_id, index) => ({
  id: `r${index}`, patient_id: "p1", game_id, game_name: game_id === "ARI" ? "蒼蠅派對任務" : undefined, mode: "test", difficulty: "normal", created_at: "2026-11-01",
  payload: { syncState: { gameResult: "saved", researchHierarchy: "verified", expectedTrialCount: 1, verifiedTrialCount: 1 }, session: { status: "completed", mode: "test", difficulty: "normal" }, rawResult: { protocolVersion: "fixture-v1" },
    trials: [{ isCorrect: false, reactionTime: 500, targetType: "normal", action: "miss", memorySpan: 3 }] },
}));
beforeEach(() => {
  resetVerifiedAccess();
  owner = "doctor-a"; localStorage.clear(); sessionStorage.clear(); window.confirm = jest.fn(() => true);
  window.HTMLElement.prototype.scrollIntoView = jest.fn(); saveNote = jest.fn().mockResolvedValue({ data: null, error: { message: "offline" } });
  supabase.auth.getUser.mockImplementation(async () => ({ data: { user: { id: owner } } }));
  supabase.auth.getSession.mockImplementation(async () => ({ data: { session: { user: { id: owner }, access_token: "fixture" } } }));
  supabase.auth.onAuthStateChange.mockImplementation((fn) => { authCallback = fn; return { data: { subscription: { unsubscribe: jest.fn() } } }; });
  supabase.from.mockImplementation((table) => {
    let inserted = false;
    const rows = owner === "doctor-a" ? table === "patients" ? patientRows : table === "game_results" ? gameRows : table === "clinician_patient_access" ? patientRows.map((p) => ({ patient_id: p.id }))
      : table === "behavioral_sessions" ? gameRows.map(r => ({ id: "s-"+r.id, source_result_id: r.id, session_status: "completed" }))
        : table === "behavioral_task_sessions" ? gameRows.map(r => ({ id: "t-"+r.id, session_id: "s-"+r.id, task_code: r.game_id, total_trials: 1, completion_status: "completed" }))
          : table === "behavioral_trials" ? gameRows.map(r => ({ id: "trial-"+r.id, task_session_id: "t-"+r.id, source_trial_key: "1" })) : [] : [];
    const query = { select() { return this; }, eq() { return this; }, in() { return this; }, order() { return this; }, range() { return this; }, abortSignal() { return this; }, limit() { return this; }, insert() { inserted = true; return this; },
      maybeSingle: () => Promise.resolve({ data: { id: owner, full_name: owner, role: "doctor" }, error: null }),
      single: () => inserted ? saveNote() : Promise.resolve({ data: { id: owner, full_name: owner, role: "doctor" }, error: null }),
      then: (resolve) => Promise.resolve({ data: rows, error: null }).then(resolve) };
    return query;
  });
});
afterEach(() => jest.clearAllMocks());
const mount = async () => { render(<MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><ClinicianDashboard/></MemoryRouter>); await screen.findByText("您好，doctor-a"); };
const openTab = (name) => fireEvent.click(within(screen.getByRole("navigation", { name: "個案資料選單" })).getByRole("button", { name }));

test("six task summaries remain neutral about low performance and all task/type filters still reach the default eight-column table", async () => {
  await mount();
  expect(screen.getByRole("heading", { name: "蒐秘蜜｜專業分析平台" })).toBeInTheDocument();
  expect(screen.getAllByRole("heading", { level: 4 }).filter((h) => ["松鼠接橡實", "圖片記憶", "跳石橋", "貓狗合唱團", "衣物分類", "幫助迷路的綿羊奶奶"].includes(h.textContent))).toHaveLength(6);
  expect(screen.queryByText("高度關注")).not.toBeInTheDocument(); expect(screen.queryByText("正常追蹤")).not.toBeInTheDocument();
  openTab(/紀錄與比較/);
  const table = screen.getByRole("table"); expect(within(table).getAllByRole("columnheader")).toHaveLength(8);
  expect(within(table).getByText("貓狗合唱團")).toBeVisible();
  expect(within(table).queryByText("蒼蠅派對任務")).not.toBeInTheDocument();
  expect(gameRows.find(row => row.game_id === "ARI").game_name).toBe("蒼蠅派對任務");
  expect(within(table).getAllByRole("row")).toHaveLength(7);
  fireEvent.click(screen.getByRole("button", { name: /全選篩選結果/ }));
  expect(within(table).getAllByRole("checkbox").every((item) => item.checked)).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "清除", exact: true }));
  expect(within(table).getAllByRole("checkbox").every((item) => !item.checked)).toBe(true);
  fireEvent.click(screen.getByRole("checkbox", { name: /CBT 跳石橋/ }));
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: "清除篩選" }));
  expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(7);
});

test("a failed note save keeps the draft and does not create a pretend saved note; switching patients restores the correct draft", async () => {
  await mount(); openTab(/個案工具/);
  fireEvent.change(screen.getByRole("textbox", { name: "醫療備註草稿" }), { target: { value: "這是甲的人工觀察" } });
  fireEvent.click(screen.getByRole("button", { name: "儲存備註" }));
  await screen.findByText(/儲存失敗，草稿已保留：offline/);
  expect(screen.getByRole("textbox", { name: "醫療備註草稿" })).toHaveValue("這是甲的人工觀察");
  expect(screen.getByText("尚無已儲存的醫療備註。")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /個案乙/ })); expect(window.confirm).toHaveBeenCalledTimes(1);
  openTab(/個案工具/); expect(screen.getByRole("textbox", { name: "醫療備註草稿" })).toHaveValue("");
  fireEvent.click(screen.getByRole("button", { name: /個案甲/ })); openTab(/個案工具/);
  expect(screen.getByRole("textbox", { name: "醫療備註草稿" })).toHaveValue("這是甲的人工觀察");
});

test("an account change clears selected patient data and ignores a late note response from the previous owner", async () => {
  let finish; saveNote.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  await mount(); openTab(/個案工具/);
  fireEvent.change(screen.getByRole("textbox", { name: "醫療備註草稿" }), { target: { value: "舊帳號的敏感草稿" } });
  fireEvent.click(screen.getByRole("button", { name: "儲存備註" })); await waitFor(() => expect(saveNote).toHaveBeenCalledTimes(1));
  owner = "doctor-b";
  await act(async () => { observeVerifiedAuth("SIGNED_IN", { user: { id: owner } }); authCallback("SIGNED_IN", { user: { id: owner } }); });
  await screen.findByText("您好，doctor-b");
  await act(async () => finish({ data: { id: "old-note", patient_id: "p1", note: "舊帳號的敏感草稿" }, error: null }));
  expect(screen.queryByText("個案甲")).not.toBeInTheDocument(); expect(screen.queryByDisplayValue("舊帳號的敏感草稿")).not.toBeInTheDocument();
});

test("refresh reflects a completed cloud upload without changing trial quality or discarding a draft", async () => {
  const previous = gameRows[0].payload.syncState;
  gameRows[0].payload.syncState = { ...previous, researchHierarchy: "pending", verifiedTrialCount: null };
  try {
    await mount(); openTab(/紀錄與比較/);
    const row = within(screen.getByRole("table")).getByText("松鼠接橡實").closest("tr"); // eslint-disable-line testing-library/no-node-access
    expect(within(row).getByText("雲端完整性待確認")).toBeInTheDocument();
    expect(within(row).getByText("✓ 通過")).toBeInTheDocument();
    openTab(/個案工具/);
    fireEvent.change(screen.getByRole("textbox", { name: "醫療備註草稿" }), { target: { value: "尚未儲存的觀察" } });
    gameRows[0].payload.syncState = previous;
    fireEvent.focus(window);
    await waitFor(() => expect(supabase.from.mock.calls.filter(([table]) => table === "game_results").length).toBe(2));
    expect(screen.getByRole("textbox", { name: "醫療備註草稿" })).toHaveValue("尚未儲存的觀察");
    openTab(/紀錄與比較/);
    const refreshed = within(screen.getByRole("table")).getByText("松鼠接橡實").closest("tr"); // eslint-disable-line testing-library/no-node-access
    expect(within(refreshed).getByText("雲端完整性已確認")).toBeInTheDocument();
  } finally { gameRows[0].payload.syncState = previous; }
});
