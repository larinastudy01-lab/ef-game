import { supabase } from "./supabaseClient";
import { measurePhase } from "./performance";

export const VERIFICATION_TTL_MS = 30000;
export const VERIFICATION_TIMEOUT_MS = 10000;
let generation = 0;
let owner; // undefined until an auth event or a server-verified user establishes it.
let subscription;
const cache = new Map();
const listeners = new Set();

export function observeVerifiedAuth(event, session) {
  const next = session?.user?.id || null;
  const boundary = event === "SIGNED_OUT" || (next && next !== owner && (owner !== undefined || event !== "INITIAL_SESSION"));
  // Same-owner token rotation does not invalidate a still-fresh server check.
  if (boundary || (event === "USER_UPDATED")) {
    generation += 1;
    cache.clear();
  }
  if (next || event === "SIGNED_OUT") owner = next;
  if (boundary || event === "USER_UPDATED") listeners.forEach((listener) => listener());
}

function ensureObserver() {
  if (!subscription && supabase.auth.onAuthStateChange) {
    subscription = supabase.auth.onAuthStateChange(observeVerifiedAuth)?.data?.subscription;
  }
}

export function subscribeVerifiedAccess(listener) {
  ensureObserver(); listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isVerificationCurrent(ticket) {
  return Boolean(ticket && ticket.generation === generation && ticket.ownerId === owner);
}

export function invalidateVerifiedAccess() {
  generation += 1; cache.clear();
}

// Explicit test reset also detaches the singleton observer from a mocked client.
export function resetVerifiedAccess() {
  invalidateVerifiedAccess(); owner = undefined;
  subscription?.unsubscribe(); subscription = undefined;
  listeners.clear();
}

function staleError() { return Object.assign(new Error("登入狀態已變更，請重新確認。"), { code: "STALE_VERIFICATION" }); }

async function verified(key, phase, operation) {
  ensureObserver();
  const prior = cache.get(key);
  if (prior && prior.generation === generation && Date.now() < prior.expiresAt) {
    return measurePhase(`${phase}.reuse`, () => prior.promise);
  }
  const revision = generation;
  const controller = new AbortController();
  let timer;
  const entry = { generation: revision, expiresAt: Infinity };
  entry.promise = measurePhase(phase, () => Promise.race([
    Promise.resolve().then(() => operation(controller.signal)),
    new Promise((_, reject) => { timer = setTimeout(() => {
      controller.abort();
      reject(Object.assign(new Error("連線逾時，請檢查網路後重試。"), { code: "VERIFICATION_TIMEOUT" }));
    }, VERIFICATION_TIMEOUT_MS); }),
  ])).then((value) => {
    if (revision !== generation) throw staleError();
    entry.expiresAt = Date.now() + VERIFICATION_TTL_MS;
    return value;
  }).catch((error) => { if (cache.get(key) === entry) cache.delete(key); throw error; })
    .finally(() => clearTimeout(timer));
  if (cache.size >= 256) cache.delete(cache.keys().next().value);
  cache.set(key, entry);
  return entry.promise;
}

export async function getVerifiedUser() {
  return verified("user", "access.auth", async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error) throw error;
    const user = data?.user || null;
    if (owner !== undefined && owner !== user?.id) {
      if (!user && owner === null) return null;
      throw staleError();
    }
    owner = user?.id || null;
    return user;
  });
}

const withSignal = (query, signal) => query.abortSignal ? query.abortSignal(signal) : query;
export async function getVerifiedProfile(user) {
  const revision = generation;
  const profile = await verified(`profile:${user.id}`, "access.profile", async (signal) => {
    const { data, error } = await withSignal(supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(), signal);
    if (error) throw error;
    return data;
  });
  if (revision !== generation || user.id !== owner) throw staleError();
  return profile;
}
export async function getVerifiedRole(user) {
  const profile = await getVerifiedProfile(user);
  return String(profile?.role || "").trim().toLowerCase();
}

export async function getVerifiedPatient(user, patientId) {
  const revision = generation;
  const patient = await verified(`patient:${user.id}:${patientId}`, "access.patient", async (signal) => {
    const { data, error } = await withSignal(supabase.from("patients").select("id,guardian_id").eq("id", patientId).maybeSingle(), signal);
    if (error) throw error;
    return data;
  });
  if (revision !== generation || user.id !== owner) throw staleError();
  return patient;
}

export async function getVerifiedPatientList() {
  return measurePhase("patients.total", async () => {
    const user = await getVerifiedUser();
    if (!user) return { ownerId: null, patients: [], generation };
    const revision = generation;
    const patients = await verified(`patients:${user.id}`, "patients.query", async (signal) => {
      const { data, error } = await withSignal(supabase.from("patients").select("*").eq("guardian_id", user.id).order("created_at", { ascending: false }), signal);
      if (error) throw error;
      return data || [];
    });
    if (revision !== generation || user.id !== owner) throw staleError();
    return { ownerId: user.id, patients, generation: revision };
  });
}

export function invalidateVerifiedPatients() {
  for (const key of cache.keys()) if (key.startsWith("patient")) cache.delete(key);
}

export function currentVerificationTicket() { return { generation, ownerId: owner }; }
