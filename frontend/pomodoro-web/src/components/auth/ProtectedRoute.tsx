import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/useAuth";

type ProtectedRouteProps = {
  children: ReactNode;
};

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { authStatus, isHydrating } = useAuth();

  if (isHydrating) {
    return null;
  }

  if (authStatus !== "authenticated") {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}
