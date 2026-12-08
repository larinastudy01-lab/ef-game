import { useState } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import ResultAccessRoute from "./ResultAccessRoute";
import { supabase } from "../lib/supabaseClient";
import { areResultMirrorsReady, retryResultStorage } from "../utils/resultSync";
import { resetVerifiedAccess } from "../lib/accessVerification";

let mockAuthChanged;
jest.mock("../lib/supabaseClient", () => ({ supabase: { auth: {
  getUser: jest.fn(), onAuthStateChange: jest.fn((callback) => {
    mockAuthChanged = callback;
    return { data: { subscription: { unsubscribe: jest.fn() } } };
  }),
}, from: jest.fn() } }));
jest.mock("../utils/resultSync", () => ({ areResultMirrorsReady: jest.fn(), retryResultStorage: jest.fn(), RESULT_SYNC_EVENT: "ef-game-result-sync" }));
jest.mock("../temporaryGameTesting/runtime", () => ({ ...jest.requireActual("../temporaryGameTesting/runtime"), isTemporaryGameTesting: () => false }));

let patient;
beforeEach(() => {
  resetVerifiedAccess();
  jest.clearAllMocks();
  supabase.auth.onAuthStateChange.mockImplementation((callback) => { mockAuthChanged = callback; return { data: { subscription: { unsubscribe: jest.fn() } } }; });
  localStorage.clear(); sessionStorage.clear();
  supabase.auth.getUser.mockResolvedValue({ data: { user: { id: "owner-a" } } });
  areResultMirrorsReady.mockReturnValue(true);
  retryResultStorage.mockResolvedValue({});
  patient = { id: "child-a", guardian_id: "owner-a" };
  supabase.from.mockImplementation((table) => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({
    data: table === "profiles" ? { role: "guardian" } : patient,
  }) }) }) }));
});

afterEach(() => { jest.useRealTimers(); });

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function open(props = {}, child = <div>private trial history</div>) {
  return render(<MemoryRouter initialEntries={[{ pathname: "/result-pa", state: { childId: "child-a" } }]}>
    <ResultAccessRoute {...props}>{child}</ResultAccessRoute>
  </MemoryRouter>);
}

test("authorized guardian can render only after real-user and patient checks", async () => {
  open();
  expect(screen.queryByText("private trial history")).toBeNull();
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  expect(supabase.from).toHaveBeenCalledWith("patients");
});

test("foreign or revoked patient cannot fall back to a local private result", async () => {
  patient = null;
  localStorage.setItem("latestPMTestResult", JSON.stringify({ childId: "child-a", score: 94 }));
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent("無法讀取");
  expect(screen.queryByText("private trial history")).toBeNull();
});

test("a claimed local clinical role does not grant clinical result access", async () => {
  localStorage.setItem("userRole", "clinician");
  open({ audience: "clinical" });
  expect(await screen.findByRole("alert")).toHaveTextContent("無法讀取");
  expect(supabase.from).not.toHaveBeenCalledWith("patients");
});

test("failed storage isolation refuses to render retained original-owner mirrors", async () => {
  areResultMirrorsReady.mockReturnValue(false);
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent("帳號隔離");
  expect(screen.queryByText("private trial history")).toBeNull();
  expect(supabase.from).not.toHaveBeenCalled();
});

test("an old pending authorization cannot reveal results after account replacement", async () => {
  let resolveOld;
  supabase.auth.getUser.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; }));
  open();
  await waitFor(() => expect(supabase.auth.getUser).toHaveBeenCalled());
  supabase.auth.getUser.mockResolvedValue({ data: { user: { id: "owner-b" } } });
  patient = null;
  await act(async () => { mockAuthChanged("SIGNED_IN", { user: { id: "owner-b" } }); });
  expect(await screen.findByRole("alert")).toHaveTextContent("無法讀取");
  await act(async () => { resolveOld({ data: { user: { id: "owner-a" } } }); });
  expect(screen.queryByText("private trial history")).toBeNull();
});

test("routine outbox notifications preserve an authorized result page selection", async () => {
  function Selection() { const [value, setValue] = useState(0); return <button onClick={() => setValue(value + 1)}>selection {value}</button>; }
  open({}, <Selection />);
  const button = await screen.findByRole("button", { name: "selection 0" });
  await act(async () => { button.click(); });
  await act(async () => { window.dispatchEvent(new CustomEvent("ef-game-result-sync")); });
  await act(async () => {
    window.dispatchEvent(new Event("focus"));
    mockAuthChanged("SIGNED_IN", { user: { id: "owner-a" } });
    mockAuthChanged("TOKEN_REFRESHED", { user: { id: "owner-a" } });
  });
  expect(screen.getByRole("button", { name: "selection 1" })).toBeInTheDocument();
  expect(supabase.auth.getUser).toHaveBeenCalledTimes(1);
});

test("sync, focus and initial-session events do not restart a pending check", async () => {
  const auth = deferred();
  supabase.auth.getUser.mockReturnValueOnce(auth.promise);
  open();
  await act(async () => {
    mockAuthChanged("INITIAL_SESSION", { user: { id: "owner-a" } });
    mockAuthChanged("TOKEN_REFRESHED", { user: { id: "owner-a" } });
    for (let index = 0; index < 5; index += 1) {
      window.dispatchEvent(new CustomEvent("ef-game-result-sync"));
      window.dispatchEvent(new Event("focus"));
    }
  });
  expect(supabase.auth.getUser).toHaveBeenCalledTimes(1);
  await act(async () => { auth.resolve({ data: { user: { id: "owner-a" } } }); });
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
});

test("a hanging auth check times out and can be retried without reloading", async () => {
  jest.useFakeTimers();
  const auth = deferred();
  supabase.auth.getUser.mockReturnValueOnce(auth.promise);
  open();
  await act(async () => { jest.advanceTimersByTime(10000); });
  expect(screen.getByRole("alert")).toHaveTextContent("連線時間較長");
  expect(screen.queryByText("private trial history")).toBeNull();
  await act(async () => { screen.getByRole("button", { name: "重新嘗試" }).click(); });
  expect(retryResultStorage).toHaveBeenCalledTimes(1);
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  // A late response from the timed-out request cannot replace the new grant.
  await act(async () => { auth.resolve({ data: { user: { id: "owner-b" } } }); });
  expect(screen.getByText("private trial history")).toBeInTheDocument();
});

test.each(["profiles", "patients"])("a hanging %s request is aborted at the deadline", async (slowTable) => {
  jest.useFakeTimers();
  const pending = deferred();
  let signal;
  supabase.from.mockImplementation((table) => ({ select: () => ({ eq: () => ({ maybeSingle: () => ({
    abortSignal: (nextSignal) => {
      if (table === slowTable) { signal = nextSignal; return pending.promise; }
      return Promise.resolve({ data: table === "profiles" ? { role: "guardian" } : patient });
    },
  }) }) }) }));
  open();
  await waitFor(() => expect(signal).toBeDefined());
  expect(signal.aborted).toBe(false);
  await act(async () => { jest.advanceTimersByTime(10000); });
  expect(signal.aborted).toBe(true);
  expect(screen.getByRole("alert")).toHaveTextContent("連線時間較長");
  await act(async () => { pending.resolve({ data: slowTable === "profiles" ? { role: "guardian" } : patient }); });
  expect(screen.queryByText("private trial history")).toBeNull();
});

test("sign-out immediately blocks an authorized page and ignores a late request", async () => {
  jest.useFakeTimers();
  open();
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  const auth = deferred();
  supabase.auth.getUser.mockReturnValueOnce(auth.promise);
  await act(async () => {
    jest.advanceTimersByTime(31000);
    window.dispatchEvent(new Event("focus"));
  });
  await act(async () => { mockAuthChanged("SIGNED_OUT", null); });
  expect(screen.getByRole("alert")).toHaveTextContent("無法讀取");
  await act(async () => { auth.resolve({ data: { user: { id: "owner-a" } } }); });
  expect(screen.queryByText("private trial history")).toBeNull();
});

test("focus rechecks an older grant and respects revoked patient access", async () => {
  jest.useFakeTimers();
  open();
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  patient = null;
  await act(async () => {
    jest.advanceTimersByTime(31000);
    window.dispatchEvent(new Event("focus"));
  });
  expect(screen.getByRole("alert")).toHaveTextContent("無法讀取");
  expect(screen.queryByText("private trial history")).toBeNull();
});

test("only recovered isolation restarts a storage-blocked check", async () => {
  areResultMirrorsReady.mockReturnValue(false);
  open();
  expect(await screen.findByRole("alert")).toHaveTextContent("帳號隔離");
  await act(async () => {
    for (let index = 0; index < 5; index += 1) window.dispatchEvent(new CustomEvent("ef-game-result-sync"));
  });
  expect(supabase.auth.getUser).toHaveBeenCalledTimes(1);
  areResultMirrorsReady.mockReturnValue(true);
  await act(async () => {
    for (let index = 0; index < 5; index += 1) window.dispatchEvent(new CustomEvent("ef-game-result-sync"));
  });
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  expect(supabase.auth.getUser).toHaveBeenCalledTimes(1);
});

test("navigating to another patient cannot reuse the previous route grant", async () => {
  function Fixture() {
    const navigate = useNavigate();
    const { state } = useLocation();
    return <>
      <button onClick={() => navigate("/result-pa", { state: { childId: "child-b" } })}>next patient</button>
      <ResultAccessRoute><div>private {state.childId}</div></ResultAccessRoute>
    </>;
  }
  render(<MemoryRouter initialEntries={[{ pathname: "/result-pa", state: { childId: "child-a" } }]}><Fixture /></MemoryRouter>);
  expect(await screen.findByText("private child-a")).toBeInTheDocument();
  const nextPatient = deferred();
  supabase.from.mockImplementation(() => ({ select: () => ({ eq: () => ({ maybeSingle: () => nextPatient.promise }) }) }));
  patient = null;
  await act(async () => { screen.getByRole("button", { name: "next patient" }).click(); });
  expect(screen.queryByText("private child-a")).toBeNull();
  expect(screen.queryByText("private child-b")).toBeNull();
  expect(screen.getByRole("status")).toHaveTextContent("正在準備頁面");
  await act(async () => { nextPatient.resolve({ data: null }); });
  expect(await screen.findByRole("alert")).toHaveTextContent("無法讀取");
  expect(screen.queryByText("private child-b")).toBeNull();
});


test("returning to the same patient reuses only a fresh server-verified grant", async () => {
  const first = open();
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  first.unmount();
  open();
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  expect(supabase.auth.getUser).toHaveBeenCalledTimes(1);
  expect(supabase.from.mock.calls.filter(([table]) => table === "patients")).toHaveLength(1);
});
test("changing the active patient invalidates the preceding route immediately", async () => {
  localStorage.setItem("ef_active_patient_id", "child-a");
  open();
  expect(await screen.findByText("private trial history")).toBeInTheDocument();
  await act(async () => {
    localStorage.setItem("ef_active_patient_id", "child-b");
    window.dispatchEvent(new Event("ef-active-patient-changed"));
  });
  expect(screen.queryByText("private trial history")).toBeNull();
  expect(await screen.findByRole("alert")).toHaveTextContent("無法讀取");
});
