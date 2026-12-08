import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResultPagePA from "./ResultPage_PA";
import { getResultsByPatientFromCloud } from "../lib/database";

jest.mock("../lib/database", () => ({ getResultsByPatientFromCloud: jest.fn() }));
jest.mock("../lib/supabaseClient", () => ({ supabase: {} }));
jest.mock("../components/AssistantEmailControls", () => ({ useAssistantEmail: () => ({}), AssistantEmailChoice: () => null, AssistantEmailStatus: () => null }));

beforeEach(() => { localStorage.clear(); sessionStorage.clear(); });

test.each(["test", "training"])("parent ARI %s history and details display the current name while stored data stays intact", async (mode) => {
  const record = { id: "historical-ari", game_id: "ARI", game_name: "蒼蠅派對任務", mode,
    finished_at: "2026-11-01T01:00:00Z", accuracy: 80, total_trials: 10,
    payload: { game: { gameId: "ARI", gameName: "蒼蠅派對任務" }, session: { status: "completed", mode } } };
  const before = JSON.stringify(record);
  getResultsByPatientFromCloud.mockResolvedValue([record]);
  localStorage.setItem("ariTestResult", JSON.stringify({ gameId: "ARI", taskName: "蒼蠅派對任務", mode }));
  const localBefore = localStorage.getItem("ariTestResult");
  render(<MemoryRouter initialEntries={[{ pathname: "/result-pa", state: { childId: "synthetic-child", gameId: "ARI" } }]}
    future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><ResultPagePA /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: /歷史紀錄 1 筆紀錄/ }));
  const history = screen.getByRole("region", { name: "測驗與訓練歷史紀錄" });
  fireEvent.click(within(history).getByRole("button", { name: /貓狗合唱團.*查看詳情/ }));
  const details = screen.getByRole("dialog", { name: "貓狗合唱團 詳細紀錄" });
  expect(within(details).getByRole("heading", { name: "貓狗合唱團" })).toBeVisible();
  expect(screen.queryByText("蒼蠅派對任務")).not.toBeInTheDocument();
  expect(JSON.stringify(record)).toBe(before);
  expect(localStorage.getItem("ariTestResult")).toBe(localBefore);
});
