import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const authState = vi.hoisted(() => ({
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
  it("renders children for unauthenticated users", () => {
    authState.authStatus = "unauthenticated";
    authState.isHydrating = false;

    expect(renderRoute(<main>Login Page</main>)).toContain("Login Page");
  });

  it("redirects authenticated users to the pomodoro home", () => {
    authState.authStatus = "authenticated";
    authState.isHydrating = false;

    const markup = renderRoute(<main>Login Page</main>);

    expect(markup).toContain('data-navigate-to="/pomodoro"');
    expect(markup).toContain('data-replace="true"');
  });

  it("renders nothing while auth is hydrating", () => {
    authState.authStatus = "unauthenticated";
    authState.isHydrating = true;

    expect(renderRoute(<main>Login Page</main>)).toBe("");
  });
});
