import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  AUTH_CHANGED_EVENT,
  clearAuth,
  getAuth,
  setAuth,
  type AuthPayload,
} from "@/services/authStorage";

type AuthContextValue = {
  auth: AuthPayload | null;
  isAuthenticated: boolean;
  saveAuth: (payload: AuthPayload) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [auth, setAuthState] = useState<AuthPayload | null>(() => getAuth());

  useEffect(() => {
    function syncAuth() {
      setAuthState(getAuth());
    }

    window.addEventListener(AUTH_CHANGED_EVENT, syncAuth);

    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, syncAuth);
    };
  }, []);

  function handleSaveAuth(payload: AuthPayload) {
    setAuth(payload);
    setAuthState(getAuth());
  }

  function handleLogout() {
    clearAuth();
    setAuthState(null);
  }

  return (
    <AuthContext.Provider
      value={{
        auth,
        isAuthenticated: Boolean(auth?.token),
        saveAuth: handleSaveAuth,
        logout: handleLogout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context == null) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
