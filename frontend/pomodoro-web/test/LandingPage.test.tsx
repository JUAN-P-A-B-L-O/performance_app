import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

const authState = vi.hoisted(() => ({
  auth: null as null | { user: { email: string } },
  isAuthenticated: false,
  logout: vi.fn(),
}));

const navigateMock = vi.hoisted(() => vi.fn());

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => authState,
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

  return {
    ...actual,
    Link: ({
      to,
      state,
      children,
      className,
      ...props
    }: {
      to: string;
      state?: { reason?: string; redirectTo?: string };
      children: ReactNode;
      className?: string;
      "aria-disabled"?: boolean;
    }) => (
      <a
        href={to}
        data-state-reason={state?.reason ?? ""}
        data-state-redirect-to={state?.redirectTo ?? ""}
        aria-disabled={props["aria-disabled"]}
        className={className}
      >
        {children}
      </a>
    ),
    useNavigate: () => navigateMock,
  };
});

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string>) =>
      (
        {
          "landing.title": "Choose your module",
          "landing.subtitle": "Select what you want to use right now.",
          "landing.pomodoro": "Pomodoro",
          "landing.pomodoroDescription": "Focus timer, local groups, history and analytics in one flow.",
          "landing.gym": "Gym Control",
          "landing.gymDescription": "Workouts, exercises, nutrition, body tracking and recovery in one module.",
          "landing.gymLockedDescription":
            "Workouts, exercises, nutrition, body tracking and recovery stay visible, but require an account to open.",
          "landing.gymLoginHint": "Sign in to unlock this module.",
          "landing.connectedAs": `Signed in as ${params?.email ?? ""}`,
          "landing.logout": "Log out",
          "common.locked": "Locked",
        } as Record<string, string>
      )[key] ?? key,
  }),
}));

import { LandingPage } from "@/pages/landing/LandingPage";

function renderLandingPage() {
  return renderToStaticMarkup(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  );
}

describe("LandingPage", () => {
  beforeEach(() => {
    authState.auth = null;
    authState.isAuthenticated = false;
    authState.logout.mockReset();
    navigateMock.mockReset();
  });

  it("routes guests through login and explains the locked gym module", () => {
    const markup = renderLandingPage();

    expect(markup).toContain('href="/login"');
    expect(markup).toContain('data-state-reason="login-required"');
    expect(markup).toContain('data-state-redirect-to="/gym"');
    expect(markup).toContain('aria-disabled="true"');
    expect(markup).toContain(">Locked<");
    expect(markup).toContain("require an account to open.");
    expect(markup).toContain("Sign in to unlock this module.");
  });

  it("links authenticated users directly to the gym module without the locked state", () => {
    authState.auth = { user: { email: "tester@example.com" } };
    authState.isAuthenticated = true;

    const markup = renderLandingPage();

    expect(markup).toContain('href="/gym"');
    expect(markup).not.toContain('data-state-reason="login-required"');
    expect(markup).not.toContain('aria-disabled="true"');
    expect(markup).not.toContain(">Locked<");
    expect(markup).toContain("Workouts, exercises, nutrition, body tracking and recovery in one module.");
  });
});
