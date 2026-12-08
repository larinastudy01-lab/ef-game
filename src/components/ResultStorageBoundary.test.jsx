import { useEffect, useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ResultStorageBoundary from "./ResultStorageBoundary";
import { getResultSyncState } from "../utils/resultSync";

jest.mock("../utils/resultSync", () => ({ getResultSyncState: jest.fn(), getResultSyncAccountId: () => "owner-a",
  retryResultStorage: jest.fn(), RESULT_SYNC_EVENT: "p0-boundary-state" }));
jest.mock("../temporaryGameTesting/runtime", () => ({ isTemporaryGameTesting: () => false }));
const healthy = { initialized: true, signedIn: true, storageError: false, unsafeToContinue: false, durabilityPending: false };
beforeEach(() => getResultSyncState.mockReturnValue(healthy));
function update(state) {
  getResultSyncState.mockReturnValue(state);
  act(() => window.dispatchEvent(new Event("p0-boundary-state")));
}

test("cloud failures preserve the mounted game and its current answer", () => {
  const cleanup = jest.fn();
  function Game() { const [answer, setAnswer] = useState(0); useEffect(() => cleanup, [cleanup]); return <button onClick={() => setAnswer(answer + 1)}>answer {answer}</button>; }
  render(<MemoryRouter initialEntries={["/test-cbt"]}><ResultStorageBoundary><Game /></ResultStorageBoundary></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "answer 0" }));
  update({ ...healthy, pending: 1, syncErrorCode: "DatabaseSyncFailed" });
  expect(screen.getByRole("button", { name: "answer 1" })).toBeVisible();
  expect(screen.queryByRole("alertdialog")).toBeNull();
  expect(cleanup).not.toHaveBeenCalled();
});

test("a confirmed local failure stops the game and recovery requires a fresh map entry", async () => {
  const cleanup = jest.fn();
  function Game() { useEffect(() => cleanup, [cleanup]); return <div>running acquisition</div>; }
  render(<MemoryRouter initialEntries={["/test-cbt"]}><ResultStorageBoundary><Game /></ResultStorageBoundary></MemoryRouter>);
  update({ ...healthy, storageError: true, unsafeToContinue: true });
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  expect(screen.queryByText("running acquisition")).toBeNull();
  expect(cleanup).toHaveBeenCalledTimes(1);
  update({ ...healthy, pendingWrites: 1 });
  expect(screen.queryByRole("link")).toBeNull();
  update(healthy);
  expect(screen.queryByText("running acquisition")).toBeNull();
  expect(screen.getByRole("link")).toHaveAttribute("href", "/test-map");
});
