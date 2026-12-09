/* eslint-disable testing-library/no-dom-import, testing-library/no-unnecessary-act, testing-library/no-node-access */
import { act } from "react";
import { createRoot } from "react-dom/client";
import { fireEvent, screen } from "@testing-library/dom";
import ResultSyncStatus from "./ResultSyncStatus";
import { getResultSyncState, retryResultStorage, startResultSync } from "../utils/resultSync";

jest.mock("../utils/resultSync", () => ({ getResultSyncState: jest.fn(), retryResultStorage: jest.fn(), retryPendingResults: jest.fn(), startResultSync: jest.fn(), RESULT_SYNC_EVENT: "test-result-sync" }));
let root, container;
const failed = { storageError: true, storageErrorKind: "quota", storageErrorSource: "outbox:unsent", pending: 0, online: true, signedIn: true };
beforeEach(() => {
  jest.clearAllMocks();
  getResultSyncState.mockReturnValue(failed);
  startResultSync.mockReturnValue(jest.fn());
  container = document.createElement("div"); document.body.appendChild(container); root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); });

test("the quota alert remains until retry succeeds", async () => {
  retryResultStorage.mockResolvedValueOnce(failed).mockResolvedValueOnce({ ...failed, storageError: false });
  await act(async () => root.render(<ResultSyncStatus/>));
  expect(screen.getByRole("alert")).toHaveTextContent("此網站的瀏覽器儲存空間已滿");
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "重試儲存" })));
  expect(screen.getByRole("alert")).toBeInTheDocument();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "重試儲存" })));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("a display cache failure explains that the original result is retained", async () => {
  getResultSyncState.mockReturnValue({ ...failed, storageErrorSource: "cache:retained" });
  await act(async () => root.render(<ResultSyncStatus/>));
  expect(screen.getByRole("alert")).toHaveTextContent("測驗原始紀錄已保留");
  expect(screen.getByRole("alert")).toHaveTextContent("請勿清除瀏覽器資料");
});

test.each([
  ["SessionExpired", "\u767b\u5165\u5df2\u5931\u6548"],
  ["DatabaseSyncFailed", "目前連線不穩，紀錄已暫存於此裝置，恢復連線後將自動重試。"],
])("login expiry is distinct from storage and cloud failure: %s", async (code, message) => {
  getResultSyncState.mockReturnValue({ pending: 1, storageError: false, initialized: true, syncErrorCode: code });
  await act(async () => root.render(<ResultSyncStatus />));
  expect(screen.getByRole("status")).toHaveTextContent(message);
  expect(screen.queryByRole("alert")).toBeNull();
});

test("a policy retry does not claim the already synced raw data is unsaved", async () => {
  getResultSyncState.mockReturnValue({ pending: 0, storageError: false, recommendationPending: 1, initialized: true });
  await act(async () => root.render(<ResultSyncStatus />));
  expect(screen.getByRole("status")).toHaveTextContent("\u6e2c\u9a57\u7d00\u9304\u5df2\u540c\u6b65");
});
test("initialized state cannot mask an active upload, and child task screens remain quiet", async () => {
  getResultSyncState.mockReturnValue({ pending: 2, initialized: true, online: true, syncing: true });
  await act(async () => root.render(<ResultSyncStatus />));
  expect(screen.getByRole("status")).toHaveTextContent("同步中");
  expect(screen.getByRole("button", { name: "重試同步" })).toBeDisabled();
  await act(async () => root.render(<ResultSyncStatus quiet />));
  expect(screen.queryByRole("status")).toBeNull();
  getResultSyncState.mockReturnValue(failed);
  await act(async () => root.render(<ResultSyncStatus quiet key="storage-failure" />));
  expect(screen.getByRole("alert")).toBeInTheDocument();
});

test("transient and permanent notifications can be dismissed without changing the queue", async () => {
  getResultSyncState.mockReturnValue({ pending: 1, online: true, signedIn: true, permanentFailed: 1 });
  await act(async () => root.render(<ResultSyncStatus />));
  expect(screen.getByRole("status")).toHaveTextContent("紀錄尚未完成同步，請聯絡管理者協助處理。");
  fireEvent.click(screen.getByRole("button", { name: "關閉同步通知" }));
  await act(async () => {});
  expect(screen.queryByRole("status")).toBeNull();
  expect(getResultSyncState().pending).toBe(1);
});
test("success is shown only after cloud confirmation and with no outstanding acquisition", async () => {
  getResultSyncState.mockReturnValue({ pending: 0, active: 0, lastConfirmedAt: "2026-12-09T00:00:00Z" });
  await act(async () => root.render(<ResultSyncStatus />));
  expect(screen.getByRole("status")).toHaveTextContent("紀錄已成功儲存。");
  getResultSyncState.mockReturnValue({ pending: 1, online: true, signedIn: true, lastConfirmedAt: "2026-12-09T00:00:00Z" });
  await act(async () => window.dispatchEvent(new Event("test-result-sync")));
  expect(screen.getByRole("status")).not.toHaveTextContent("紀錄已成功儲存。");
});
