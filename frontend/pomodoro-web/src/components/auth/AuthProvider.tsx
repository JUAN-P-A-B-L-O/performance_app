import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import {
  AUTH_CHANGED_EVENT,
  clearAuthRecoveryState,
  clearPendingVerification,
  clearAuth,
  getAuth,
  getAuthRecoveryState,
  getPendingVerification,
  isTokenExpired,
  setPendingVerification,
  setAuth,
  type AuthPayload,
  type AuthRecoveryState,
  type PendingVerificationPayload,
} from "@/services/authStorage";
import { migrateAnonymousDataToAccount } from "@/services/accountDataMigration";
import { AuthServiceError, ensureValidAccessToken, handleRejectedSessionError, hydrateAuthSession } from "@/services/authService";

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuthState] = useState<AuthPayload | null>(() => getAuth());
  const [authRecovery, setAuthRecovery] = useState<AuthRecoveryState | null>(() => getAuthRecoveryState());
  const [pendingVerification, setPendingVerificationState] = useState<PendingVerificationPayload | null>(
    () => getPendingVerification()
  );
  const [isHydrating, setIsHydrating] = useState(() => getAuth() != null);

  useEffect(() => {
    function syncAuth() {
      const nextAuth = getAuth();
      const nextAuthRecovery = getAuthRecoveryState();
      const nextPendingVerification = getPendingVerification();
      setAuthState(nextAuth);
      setAuthRecovery(nextAuthRecovery);
      setPendingVerificationState(nextPendingVerification);
      setIsHydrating(nextAuth != null);
    }

    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth);

    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth);
    };
  }, []);

  useEffect(() => {
    if (auth == null) {
      setIsHydrating(false);
      return;
    }

    let isActive = true;
    setIsHydrating(true);

    void hydrateAuthSession()
      .then((result) => {
        if (!isActive) {
          return;
        }

        if (result.status === "authenticated") {
          setAuthState(result.auth);
          setPendingVerificationState(null);
          return;
        }

        setAuthState(null);
        setPendingVerificationState(
          result.status === "pending-verification" ? result.pendingVerification : null
        );
      })
      .finally(() => {
        if (isActive) {
          setIsHydrating(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [auth?.token]);

  useEffect(() => {
    if (auth == null) {
      return;
    }

    if (auth.refreshExpiresAt == null || isTokenExpired(auth.refreshExpiresAt)) {
      handleRejectedSessionError(
        new AuthServiceError("AUTHENTICATION_REQUIRED", "Authentication required."),
        auth.user.email,
        { reason: "SESSION_EXPIRED" }
      );
      setAuthState(null);
      return;
    }

    const refreshExpiresAt = Date.parse(auth.refreshExpiresAt);

    const logoutTimeoutId = window.setTimeout(() => {
      handleRejectedSessionError(
        new AuthServiceError("AUTHENTICATION_REQUIRED", "Authentication required."),
        auth.user.email,
        { reason: "SESSION_EXPIRED" }
      );
      setAuthState(null);
    }, Math.max(refreshExpiresAt - Date.now(), 0));

    let refreshTimeoutId: number | null = null;

    if (!isTokenExpired(auth.expiresAt)) {
      const accessExpiresAt = Date.parse(auth.expiresAt);
      const refreshDelay = Math.max(accessExpiresAt - Date.now() - 30_000, 0);

      refreshTimeoutId = window.setTimeout(() => {
        void ensureValidAccessToken({ forceRefresh: true });
      }, refreshDelay);
    }

    return () => {
      window.clearTimeout(logoutTimeoutId);

      if (refreshTimeoutId != null) {
        window.clearTimeout(refreshTimeoutId);
      }
    };
  }, [auth?.expiresAt, auth?.refreshExpiresAt]);

  useEffect(() => {
    if (auth == null || isHydrating) {
      return;
    }

    void migrateAnonymousDataToAccount(auth);
  }, [auth, isHydrating]);

  function handleSaveAuth(payload: AuthPayload) {
    setAuth(payload);
    setAuthState(getAuth());
    setPendingVerificationState(null);
    setIsHydrating(true);
  }

  function handleSavePendingVerification(payload: PendingVerificationPayload) {
    setPendingVerification(payload);
    setPendingVerificationState(getPendingVerification());
    setAuthState(null);
    setIsHydrating(false);
  }

  function handleClearPendingVerification() {
    clearPendingVerification();
    setPendingVerificationState(null);
  }

  function handleClearAuthRecovery() {
    clearAuthRecoveryState();
    setAuthRecovery(null);
  }

  function handleLogout() {
    clearAuth();
    setAuthState(null);
    setPendingVerificationState(null);
    setIsHydrating(false);
  }

  return (
    <AuthContext.Provider
      value={{
        auth,
        authStatus: auth != null
          ? "authenticated"
          : pendingVerification != null
            ? "pending-verification"
            : "unauthenticated",
        authRecovery,
        pendingVerification,
        isAuthenticated: Boolean(auth?.token),
        isHydrating,
        saveAuth: handleSaveAuth,
        savePendingVerification: handleSavePendingVerification,
        clearAuthRecovery: handleClearAuthRecovery,
        clearPendingVerification: handleClearPendingVerification,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
