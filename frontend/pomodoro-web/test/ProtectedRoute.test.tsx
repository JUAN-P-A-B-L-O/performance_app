import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const authState = vi.hoisted(() => ({
  authRecovery: null as null | { reason: "LOGIN_REQUIRED" | "SESSION_EXPIRED" | "PENDING_VERIFICATION" },
  authStatus: "unauthenticated" as "unauthenticated" | "pending-verification" | "authenticated",
  isHydrating: false,
}));

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => authState,
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

  return {
    ...actual,
    Navigate: ({
      to,
      replace,
      state,
    }: {
      to: string;
      replace?: boolean;
      state?: { reason?: string };
    }) => (
      <div
        data-navigate-to={to}
        data-replace={String(Boolean(replace))}
        data-reason={state?.reason ?? ""}
      />
    ),
  };
});

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

function renderRoute(children: ReactNode) {
  return renderToStaticMarkup(<ProtectedRoute>{children}</ProtectedRoute>);
}

describe("ProtectedRoute", () => {
  it("renders children for authenticated users", () => {
    authState.authStatus = "authenticated";
    authState.authRecovery = null;
    authState.isHydrating = false;

    expect(renderRoute(<main>Gym Page</main>)).toContain("Gym Page");
  });

  it("redirects unauthenticated users to login with a login-required reason", () => {
    authState.authStatus = "unauthenticated";
    authState.authRecovery = null;
    authState.isHydrating = false;

    const markup = renderRoute(<main>Gym Page</main>);

    expect(markup).toContain('data-navigate-to="/login"');
    expect(markup).toContain('data-reason="login-required"');
  });

  it("redirects expired sessions to login with a session-expired reason", () => {
    authState.authStatus = "unauthenticated";
    authState.authRecovery = { reason: "SESSION_EXPIRED" };
    authState.isHydrating = false;

    const markup = renderRoute(<main>Gym Page</main>);

    expect(markup).toContain('data-navigate-to="/login"');
    expect(markup).toContain('data-reason="session-expired"');
  });
});
