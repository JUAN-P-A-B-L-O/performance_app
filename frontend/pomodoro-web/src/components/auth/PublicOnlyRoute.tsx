import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/components/auth/useAuth";
import { DEFAULT_AUTHENTICATED_ROUTE, getRedirectAfterLogin } from "@/services/authStorage";

type PublicOnlyRouteProps = {
  children: ReactNode;
};

export function PublicOnlyRoute({ children }: PublicOnlyRouteProps) {
  const { authStatus, isHydrating } = useAuth();

  if (isHydrating) {
    return null;
  }

  if (authStatus === "authenticated") {
    return <Navigate to={getRedirectAfterLogin() ?? DEFAULT_AUTHENTICATED_ROUTE} replace />;
  }

  return <>{children}</>;
}
