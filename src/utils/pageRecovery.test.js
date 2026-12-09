import { retireLegacyWorkers, prepareRecoveryReload } from "./pageRecovery";
import { waitForDurableStorage } from "./resultStorageRuntime";
import { getResultSyncState } from "./resultSync";
jest.mock("./resultStorageRuntime", () => ({ waitForDurableStorage: jest.fn() }));
jest.mock("./resultSync", () => ({ getResultSyncState: jest.fn() }));
test("retirement only unregisters the deployment's known legacy workers", async () => {
  const base = window.location.origin + (process.env.PUBLIC_URL || "") + "/";
  const make = (scope, scriptURL) => ({ scope, active: { scriptURL }, unregister: jest.fn(async () => true) });
  const ours = make(base, base + "service-worker.js"), unrelated = make(base + "other/", base + "other/sw.js"), unknown = make(base, base + "custom.js");
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { getRegistrations: async () => [ours, unrelated, unknown] } });
  await retireLegacyWorkers();
  expect(ours.unregister).toHaveBeenCalledTimes(1);
  expect(unrelated.unregister).not.toHaveBeenCalled(); expect(unknown.unregister).not.toHaveBeenCalled();
});
test("reload does not discard an uncommitted or failed local save", async () => {
  waitForDurableStorage.mockResolvedValue(); getResultSyncState.mockReturnValue({ storageError: true });
  await expect(prepareRecoveryReload()).rejects.toThrow("LocalSavePending");
  waitForDurableStorage.mockRejectedValue(new Error("IndexedDB commit failed"));
  await expect(prepareRecoveryReload()).rejects.toThrow("IndexedDB commit failed");
});
