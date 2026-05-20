import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

const authMocks = vi.hoisted(() => ({
  isAuthenticated: false,
  isHydrating: false,
}));

const reactStateMocks = vi.hoisted(() => ({
  callIndex: 0,
  overrides: new Map<number, unknown>(),
}));

const getPomodoroAnalyticsMock = vi.hoisted(() => vi.fn());

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");

  return {
    ...actual,
    useEffect: (effect: () => void | (() => void)) => {
      effect();
    },
    useState: (initial: unknown) => {
      const index = reactStateMocks.callIndex++;
      const value = reactStateMocks.overrides.has(index)
        ? reactStateMocks.overrides.get(index)
        : typeof initial === "function"
          ? (initial as () => unknown)()
          : initial;

      return [value, vi.fn()] as const;
    },
  };
});

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => ({
    isAuthenticated: authMocks.isAuthenticated,
    isHydrating: authMocks.isHydrating,
  }),
}));

vi.mock("@/api/pomodoros.api", () => ({
  getPomodoroAnalytics: getPomodoroAnalyticsMock,
}));

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) =>
      ({
        "common.state.notice": "Notice",
        "common.state.loading": "Loading",
        "common.state.loadingHint": "This should only take a moment.",
        "pomodoro.analytics.eyebrow": "Focus analytics",
        "pomodoro.analytics.title": "Analytics",
        "pomodoro.analytics.subtitle": "Review your recent focus patterns.",
        "pomodoro.analytics.filters.range": "Range",
        "pomodoro.analytics.filters.last7": "Last 7 days",
        "pomodoro.analytics.filters.last30": "Last 30 days",
        "pomodoro.analytics.filters.custom": "Custom",
        "pomodoro.analytics.filters.grouping": "Grouping",
        "pomodoro.analytics.grouping.day": "Day",
        "pomodoro.analytics.grouping.week": "Week",
        "pomodoro.analytics.grouping.month": "Month",
        "pomodoro.analytics.loginRequired.title": "Sign in to open synced analytics",
        "pomodoro.analytics.loginRequired.body":
          "Analytics depend on your saved account sessions. Keep using the timer anonymously or sign in when you want synced reports and streak tracking.",
        "pomodoro.analytics.loginRequired.cta": "Sign in",
        "pomodoro.analytics.back": "Back to timer",
        "pomodoro.analytics.loading": "Loading your analytics...",
      })[key] ?? key,
    formatDate: (value: string) => value,
    formatDuration: (value: number) => `${value}m`,
    formatNumber: (value: number) => String(value),
  }),
}));

import { AnalyticsPage } from "@/pages/analytics/AnalyticsPage";

describe("AnalyticsPage", () => {
  beforeEach(() => {
    authMocks.isAuthenticated = false;
    authMocks.isHydrating = false;
    reactStateMocks.callIndex = 0;
    reactStateMocks.overrides = new Map<number, unknown>([
      [5, false],
      [6, ""],
    ]);
    getPomodoroAnalyticsMock.mockReset();
  });

  afterEach(() => {
    reactStateMocks.callIndex = 0;
    reactStateMocks.overrides.clear();
  });

  it("shows the login-required panel and skips analytics loading for guests", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <AnalyticsPage />
      </MemoryRouter>,
    );

    expect(markup).toContain("Sign in to open synced analytics");
    expect(markup).toContain("Analytics depend on your saved account sessions.");
    expect(markup).toContain('href="/login"');
    expect(markup).toContain('href="/pomodoro"');
    expect(markup).not.toContain("Loading your analytics...");
    expect(getPomodoroAnalyticsMock).not.toHaveBeenCalled();
  });
});
