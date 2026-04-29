import { createContext } from "react";
import type { AuthPayload } from "@/services/authStorage";

export type AuthContextValue = {
  auth: AuthPayload | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  saveAuth: (payload: AuthPayload) => void;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
