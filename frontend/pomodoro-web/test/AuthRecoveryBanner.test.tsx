import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const authState = vi.hoisted(() => ({
  auth: null as null | { token: string },
  authRecovery: null as null | {
    reason: "LOGIN_REQUIRED" | "SESSION_EXPIRED" | "PENDING_VERIFICATION";
  },
  clearAuthRecovery: vi.fn(),
}));

const locationState = vi.hoisted(() => ({
  pathname: "/pomodoro",
}));

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => authState,
}));

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) => {
      const translations: Record<string, string> = {
        "common.state.notice": "Notice",
        "auth.recovery.sessionExpired.title": "Your session expired",
        "auth.recovery.sessionExpired.body": "Protected requests are no longer being saved to your account. Sign in again before continuing synced work.",
        "auth.recovery.loginRequired.title": "Sign in required",
        "auth.recovery.loginRequired.body": "This action depends on your account. Sign in to keep protected data synced and visible.",
        "auth.recovery.signIn": "Sign in",
        "auth.recovery.dismiss": "Dismiss",
      };

      return translations[key] ?? key;
    },
  }),
}));

vi.mock("react-router-dom", () => ({
  Link: ({
    children,
    state,
    to,
  }: {
    children: string;
    state?: { reason?: string };
    to: string;
  }) => <a data-reason={state?.reason ?? ""} data-to={to}>{children}</a>,
  useLocation: () => locationState,
}));

vi.mock("@/components/state/StatePanel", () => ({
  StatePanel: ({
    actions,
    body,
    status,
    title,
  }: {
    actions?: ReactNode;
    body?: string;
    status?: string;
    title: string;
  }) => (
    <section>
      <span>{status}</span>
      <h2>{title}</h2>
      <p>{body}</p>
      <div>{actions}</div>
    </section>
  ),
}));

import { AuthRecoveryBanner } from "@/components/auth/AuthRecoveryBanner";

describe("AuthRecoveryBanner", () => {
  it("renders the session-expired recovery banner with a sign-in link", () => {
    authState.auth = null;
    authState.authRecovery = { reason: "SESSION_EXPIRED" };
    locationState.pathname = "/pomodoro";

    const markup = renderToStaticMarkup(<AuthRecoveryBanner />);

    expect(markup).toContain("Your session expired");
    expect(markup).toContain("Protected requests are no longer being saved to your account.");
    expect(markup).toContain('data-to="/login"');
    expect(markup).toContain('data-reason="session-expired"');
    expect(markup).toContain(">Dismiss<");
  });

  it("renders the login-required recovery banner with the login-required reason", () => {
    authState.auth = null;
    authState.authRecovery = { reason: "LOGIN_REQUIRED" };
    locationState.pathname = "/pomodoro";

    const markup = renderToStaticMarkup(<AuthRecoveryBanner />);

    expect(markup).toContain("Sign in required");
    expect(markup).toContain("This action depends on your account.");
    expect(markup).toContain('data-reason="login-required"');
  });

  it("does not render on auth pages or for pending verification recovery", () => {
    authState.auth = null;
    authState.authRecovery = { reason: "SESSION_EXPIRED" };
    locationState.pathname = "/login";

    expect(renderToStaticMarkup(<AuthRecoveryBanner />)).toBe("");

    authState.authRecovery = { reason: "PENDING_VERIFICATION" };
    locationState.pathname = "/pomodoro";

    expect(renderToStaticMarkup(<AuthRecoveryBanner />)).toBe("");
  });
});
