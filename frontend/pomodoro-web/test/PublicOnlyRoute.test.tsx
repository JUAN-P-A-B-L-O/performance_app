import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const authState = vi.hoisted(() => ({
  authStatus: "unauthenticated" as "unauthenticated" | "pending-verification" | "authenticated",
  isHydrating: false,
}));

const authStorageMocks = vi.hoisted(() => ({
  getRedirectAfterLogin: vi.fn(() => null as null | string),
}));

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => authState,
}));

vi.mock("@/services/authStorage", () => ({
  DEFAULT_AUTHENTICATED_ROUTE: "/gym",
  getRedirectAfterLogin: authStorageMocks.getRedirectAfterLogin,
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

  return {
    ...actual,
    Navigate: ({ to, replace }: { to: string; replace?: boolean }) => (
      <div data-navigate-to={to} data-replace={String(Boolean(replace))} />
    ),
  };
});

import { PublicOnlyRoute } from "@/components/auth/PublicOnlyRoute";

function renderRoute(children: ReactNode) {
  return renderToStaticMarkup(<PublicOnlyRoute>{children}</PublicOnlyRoute>);
}

describe("PublicOnlyRoute", () => {
  beforeEach(() => {
    authStorageMocks.getRedirectAfterLogin.mockReset();
    authStorageMocks.getRedirectAfterLogin.mockReturnValue(null);
  });

  it("renders children for unauthenticated users", () => {
    authState.authStatus = "unauthenticated";
    authState.isHydrating = false;

    expect(renderRoute(<main>Login Page</main>)).toContain("Login Page");
  });

  it("redirects authenticated users to the default authenticated route", () => {
    authState.authStatus = "authenticated";
    authState.isHydrating = false;

    const markup = renderRoute(<main>Login Page</main>);

    expect(markup).toContain('data-navigate-to="/gym"');
    expect(markup).toContain('data-replace="true"');
  });

  it("redirects authenticated users to the stored post-login route when present", () => {
    authState.authStatus = "authenticated";
    authState.isHydrating = false;
    authStorageMocks.getRedirectAfterLogin.mockReturnValue("/gym/workouts/today");

    const markup = renderRoute(<main>Login Page</main>);

    expect(markup).toContain('data-navigate-to="/gym/workouts/today"');
    expect(markup).toContain('data-replace="true"');
  });

  it("renders nothing while auth is hydrating", () => {
    authState.authStatus = "unauthenticated";
    authState.isHydrating = true;

    expect(renderRoute(<main>Login Page</main>)).toBe("");
  });
});
