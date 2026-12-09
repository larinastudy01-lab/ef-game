import React, { lazy, Suspense } from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import AppErrorBoundary from "./AppErrorBoundary";
import { prepareRecoveryReload } from "../utils/pageRecovery";
import { getRuntimeDiagnostics } from "../utils/runtimeDiagnostics";
jest.mock("../utils/pageRecovery", () => ({ prepareRecoveryReload: jest.fn() }));
jest.mock("../utils/resultSync", () => ({ retryResultStorage: jest.fn(async () => {}) }));
beforeEach(() => { sessionStorage.clear(); jest.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => jest.restoreAllMocks());
function Broken() { throw new TypeError("private child name and token must not be logged"); }
test("a render exception leaves a recovery screen; failed local saves block reload", async () => {
  prepareRecoveryReload.mockRejectedValueOnce(new Error("LocalSavePending"));
  render(<AppErrorBoundary><Broken /></AppErrorBoundary>);
  expect(screen.getByRole("heading")).toHaveTextContent("畫面暫時無法顯示");
  fireEvent.click(screen.getByRole("button", { name: "重新載入" }));
  await act(async () => {});
  expect(screen.getByText(/本機紀錄尚未保存完成/)).toBeInTheDocument();
  expect(JSON.stringify(getRuntimeDiagnostics())).not.toContain("private child");
});
test("a rejected lazy chunk is recoverable and does not cause an automatic reload loop", async () => {
  const chunk = Object.assign(new Error("Loading chunk 123 failed"), { name: "ChunkLoadError" });
  const Page = lazy(() => Promise.reject(chunk));
  render(<AppErrorBoundary><Suspense fallback="loading"><Page /></Suspense></AppErrorBoundary>);
  await act(async () => {});
  expect(screen.getByText("頁面資源載入失敗，請重新載入。")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "重新載入" })).toBeEnabled();
});
test("unhandled promise failures have a runtime recovery screen, not a network message", () => {
  render(<AppErrorBoundary><p>game</p></AppErrorBoundary>);
  const event = new Event("unhandledrejection");
  event.reason = new ReferenceError("private-secret");
  act(() => window.dispatchEvent(event));
  expect(screen.getByRole("heading")).toHaveTextContent("畫面暫時無法顯示");
  expect(screen.getByText(/執行錯誤/)).toBeInTheDocument();
  expect(JSON.stringify(getRuntimeDiagnostics())).not.toContain("private-secret");
});
