import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";

type PublicOnlyRouteProps = {
  children: ReactNode;
};

export function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
  const { authStatus, isHydrating } = useAuth();

  if (isHydrating) {
    return null;
  }

  if (authStatus === "authenticated") {
    return <Navigate to="/pomodoro" replace />;
  }

  return <>{children}</>;
}
