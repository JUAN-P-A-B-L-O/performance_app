import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import {
  AUTH_CHANGED_EVENT,
  clearPendingVerification,
  clearAuth,
  getAuth,
  getPendingVerification,
  isTokenExpired,
  setPendingVerification,
  setAuth,
  type AuthPayload,
  type PendingVerificationPayload,
} from "@/services/authStorage";
import { migrateAnonymousDataToAccount } from "@/services/accountDataMigration";
import { ensureValidAccessToken, getCurrentUser } from "@/services/authService";

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuthState] = useState<AuthPayload | null>(() => getAuth());
  const [pendingVerification, setPendingVerificationState] = useState<PendingVerificationPayload | null>(
    () => getPendingVerification()
  );
  const [isHydrating, setIsHydrating] = useState(() => getAuth() != null);

  useEffect(() => {
    function syncAuth() {
      const nextAuth = getAuth();
      const nextPendingVerification = getPendingVerification();
      setAuthState(nextAuth);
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

    void ensureValidAccessToken()
      .then((nextAuth) => {
        if (!isActive || nextAuth == null) {
          return null;
        }

        return getCurrentUser();
      })
      .then((user) => {
        if (!isActive || user == null) {
          return;
        }

        const storedAuth = getAuth();

        if (storedAuth == null) {
          setAuthState(null);
          return;
        }

        const nextAuth: AuthPayload = { ...storedAuth, user };
        setAuth(nextAuth);
        setAuthState(nextAuth);
      })
      .catch(() => {
        if (!isActive) {
          return;
        }

        const storedAuth = getAuth();
        setAuthState(storedAuth);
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
      clearAuth();
      setAuthState(null);
      return;
    }

    const refreshExpiresAt = Date.parse(auth.refreshExpiresAt);

    const logoutTimeoutId = window.setTimeout(() => {
      clearAuth();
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

  function handleSaveAuth(payload: AuthPayload) {
    setAuth(payload);
    setAuthState(getAuth());
    setPendingVerificationState(null);
    setIsHydrating(true);

    void migrateAnonymousDataToAccount(payload).finally(() => {
      setIsHydrating(false);
    });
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
        pendingVerification,
        isAuthenticated: Boolean(auth?.token),
        isHydrating,
        saveAuth: handleSaveAuth,
        savePendingVerification: handleSavePendingVerification,
        clearPendingVerification: handleClearPendingVerification,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
