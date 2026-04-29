import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import {
  AUTH_CHANGED_EVENT,
  clearAuth,
  getAuth,
  setAuth,
  type AuthPayload,
} from "@/services/authStorage";
import { getCurrentUser } from "@/services/authService";

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuthState] = useState<AuthPayload | null>(() => getAuth());
  const [isHydrating, setIsHydrating] = useState(() => getAuth() != null);

  useEffect(() => {
    function syncAuth() {
      const nextAuth = getAuth();
      setAuthState(nextAuth);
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

    void getCurrentUser()
      .then((user) => {
        if (!isActive) {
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

    const expiresAt = Date.parse(auth.expiresAt);

    if (Number.isNaN(expiresAt) || expiresAt <= Date.now()) {
      clearAuth();
      setAuthState(null);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      clearAuth();
      setAuthState(null);
    }, expiresAt - Date.now());

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [auth?.expiresAt]);

  function handleSaveAuth(payload: AuthPayload) {
    setAuth(payload);
    setAuthState(getAuth());
    setIsHydrating(false);
  }

  function handleLogout() {
    clearAuth();
    setAuthState(null);
    setIsHydrating(false);
  }

  return (
    <AuthContext.Provider
      value={{
        auth,
        isAuthenticated: Boolean(auth?.token),
        isHydrating,
        saveAuth: handleSaveAuth,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
