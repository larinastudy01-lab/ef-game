import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import { isSessionExpiredError } from "../lib/authErrors";
import { currentVerificationTicket, getVerifiedRole, getVerifiedUser, invalidateVerifiedAccess, isVerificationCurrent, observeVerifiedAuth } from "../lib/accessVerification";

const ACCESS_STATE = {
  checking: "checking",
  allowed: "allowed",
  denied: "denied",
};
const NO_ROLE_RESTRICTIONS = [];

function normalizeRole(role) {
  return String(role || "").trim().toLowerCase();
}

export function isAllowedRole(role, allowedRoles) {
  if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) return true;
  const normalizedRole = normalizeRole(role);
  return allowedRoles.some((allowedRole) => normalizeRole(allowedRole) === normalizedRole);
}

function ProtectedRoute({ children, allowedRoles = NO_ROLE_RESTRICTIONS, redirectTo = "/login" }) {
  const location = useLocation();
  const [accessState, setAccessState] = useState(ACCESS_STATE.checking);
  const [authExpired, setAuthExpired] = useState(false);
  const [ticket, setTicket] = useState(null);
  const [retry, setRetry] = useState(0);
  const roleScope = allowedRoles.map(normalizeRole).sort().join(",");
  const [verifiedScope, setVerifiedScope] = useState("");

  useEffect(() => {
    let active = true;
    let revision = 0;
    let authTimer;
    let deadline;
    let observedOwner;
    let pending = false;
    let lastValidated = 0;

    const validateUser = async () => {
      if (pending) return;
      pending = true;
      const request = ++revision;
      const current = () => active && request === revision;
      deadline = window.setTimeout(() => { if (current()) { ++revision; pending = false; setAccessState("timeout"); } }, 10000);
      try {
        const user = await getVerifiedUser();
        if (!current()) return;
        observedOwner = user?.id || null;

        if (!user) {
          if (current()) { setAuthExpired(true); setAccessState(ACCESS_STATE.denied); }
          return;
        }

        if (!roleScope) {
          if (current()) { setAuthExpired(false); setTicket(currentVerificationTicket()); setVerifiedScope(roleScope); lastValidated = Date.now(); setAccessState(ACCESS_STATE.allowed); }
          return;
        }

        const role = await getVerifiedRole(user);
        if (current()) {
          setAuthExpired(false);
          setTicket(currentVerificationTicket()); setVerifiedScope(roleScope); lastValidated = Date.now();
          setAccessState(
            isAllowedRole(role, roleScope ? roleScope.split(",") : [])
              ? ACCESS_STATE.allowed
              : ACCESS_STATE.denied
          );
        }
      } catch (error) {
        // Fail closed: a profile/network error must never reveal a protected page.
        console.warn("Protected route validation failed:", error);
        if (current()) { setAuthExpired(isSessionExpiredError(error)); setAccessState(error?.code === "VERIFICATION_TIMEOUT" ? "timeout" : isSessionExpiredError(error) ? ACCESS_STATE.denied : "error"); }
      } finally {
        if (request === revision) { window.clearTimeout(deadline); pending = false; }
      }
    };

    validateUser();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      observeVerifiedAuth(event, session);
      if (event === "SIGNED_OUT") {
        ++revision;
        pending = false;
        window.clearTimeout(deadline);
        window.clearTimeout(authTimer);
        setAuthExpired(true);
        setAccessState(ACCESS_STATE.denied);
        return;
      }

      // INITIAL_SESSION can arrive before getUser() finishes. Ignore an empty
      // initial event so it cannot race the authoritative validation above.
      if (!session?.user) return;
      if (event === "INITIAL_SESSION" && observedOwner === undefined) { observedOwner = session.user.id; return; }
      if (session.user.id === observedOwner && ["INITIAL_SESSION", "SIGNED_IN", "TOKEN_REFRESHED"].includes(event)) return;
      observedOwner = session.user.id;

      setAccessState(ACCESS_STATE.checking);
      const scheduled = ++revision;
      pending = false;
      window.clearTimeout(deadline);
      window.clearTimeout(authTimer);
      // Return from the auth callback before requesting authenticated data.
      authTimer = window.setTimeout(() => {
        if (active && scheduled === revision) void validateUser();
      }, 0);
    });

    const refresh = () => {
      if (Date.now() - lastValidated < 30000 || pending) return;
      setAccessState(ACCESS_STATE.checking); void validateUser();
    };
    window.addEventListener("focus", refresh); window.addEventListener("online", refresh);
    return () => {
      active = false;
      ++revision;
      window.clearTimeout(authTimer);
      window.clearTimeout(deadline);
      window.removeEventListener("focus", refresh); window.removeEventListener("online", refresh);
      authListener.subscription.unsubscribe();
    };
  }, [roleScope, retry]);

  if (accessState === "timeout" || accessState === "error") return <div className="route-loading" role="alert"><div><p>連線時間較長，請檢查網路後重試。</p><button onClick={() => { invalidateVerifiedAccess(); setAccessState(ACCESS_STATE.checking); setRetry(value => value + 1); }}>重新嘗試</button></div></div>;
  if (accessState === ACCESS_STATE.checking || (accessState === ACCESS_STATE.allowed && (verifiedScope !== roleScope || !isVerificationCurrent(ticket)))) {
    return <div className="route-loading">載入中...</div>;
  }

  if (accessState === ACCESS_STATE.denied) {
    return <Navigate to={redirectTo} replace state={{ from: location.pathname + location.search, authExpired }} />;
  }

  // This guard improves navigation UX only. Supabase RLS remains the authority
  // that must enforce access to every patient and clinical record.
  return children;
}

export default ProtectedRoute;
