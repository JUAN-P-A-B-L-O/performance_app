import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

const authState = vi.hoisted(() => ({
  auth: null as null | { user: { email: string } },
  authRecovery: null as null | { reason: "LOGIN_REQUIRED" | "SESSION_EXPIRED" | "PENDING_VERIFICATION" },
  pendingVerification: null as null | { email: string; state: "PENDING_VERIFICATION" },
  clearAuthRecovery: vi.fn(),
  saveAuth: vi.fn(),
  savePendingVerification: vi.fn(),
  clearPendingVerification: vi.fn(),
}));

const authStorageMocks = vi.hoisted(() => ({
  getRedirectAfterLogin: vi.fn(() => null as null | string),
  consumeRedirectAfterLogin: vi.fn(() => null as null | string),
  setRedirectAfterLogin: vi.fn(),
}));

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => authState,
}));

vi.mock("@/services/authStorage", () => ({
  DEFAULT_AUTHENTICATED_ROUTE: "/gym",
  consumeRedirectAfterLogin: authStorageMocks.consumeRedirectAfterLogin,
  getRedirectAfterLogin: authStorageMocks.getRedirectAfterLogin,
  setRedirectAfterLogin: authStorageMocks.setRedirectAfterLogin,
}));

vi.mock("@/services/authService", () => ({
  AuthServiceError: class AuthServiceError extends Error {},
  login: vi.fn(),
  signup: vi.fn(),
}));

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
  }),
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

import { LoginPage } from "@/pages/login/LoginPage";

function renderPage() {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={["/login"]}>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    authState.auth = null;
    authState.authRecovery = null;
    authState.pendingVerification = null;
    authState.clearAuthRecovery.mockReset();
    authState.saveAuth.mockReset();
    authState.savePendingVerification.mockReset();
    authState.clearPendingVerification.mockReset();
    authStorageMocks.getRedirectAfterLogin.mockReset();
    authStorageMocks.getRedirectAfterLogin.mockReturnValue(null);
    authStorageMocks.consumeRedirectAfterLogin.mockReset();
    authStorageMocks.setRedirectAfterLogin.mockReset();
  });

  it("redirects authenticated users to the stored post-login route", () => {
    authState.auth = { user: { email: "member@example.com" } };
    authStorageMocks.getRedirectAfterLogin.mockReturnValue("/gym/workouts/today");

    const markup = renderPage();

    expect(markup).toContain('data-navigate-to="/gym/workouts/today"');
    expect(markup).toContain('data-replace="true"');
  });

  it("redirects authenticated users to the default authenticated route when no redirect is stored", () => {
    authState.auth = { user: { email: "member@example.com" } };

    const markup = renderPage();

    expect(markup).toContain('data-navigate-to="/gym"');
    expect(markup).toContain('data-replace="true"');
  });
});
