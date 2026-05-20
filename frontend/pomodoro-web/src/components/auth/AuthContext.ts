import { createContext } from "react";
import type { AuthPayload, PendingVerificationPayload } from "@/services/authStorage";

export type AuthStatus = "unauthenticated" | "pending-verification" | "authenticated";

export type AuthContextValue = {
  auth: AuthPayload | null;
  authStatus: AuthStatus;
  pendingVerification: PendingVerificationPayload | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  saveAuth: (payload: AuthPayload) => void;
  savePendingVerification: (payload: PendingVerificationPayload) => void;
  clearPendingVerification: () => void;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
