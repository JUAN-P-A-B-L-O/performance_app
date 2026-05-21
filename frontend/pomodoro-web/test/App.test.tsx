import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const routerState = vi.hoisted(() => ({
  initialEntries: ["/"],
}));

vi.mock("react-router-dom", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

  return {
    ...actual,
    BrowserRouter: ({ children }: { children: ReactNode }) => (
      <actual.MemoryRouter initialEntries={routerState.initialEntries}>{children}</actual.MemoryRouter>
    ),
  };
});

vi.mock("../src/components/auth/AuthProvider", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("../src/components/auth/AuthRecoveryBanner", () => ({
  AuthRecoveryBanner: () => <div data-auth-recovery-banner="true" />,
}));

vi.mock("../src/components/LanguageSelector", () => ({
  LanguageSelector: () => <div data-language-selector="true" />,
}));

vi.mock("../src/components/navigation/NavigationHistoryTracker", () => ({
  NavigationHistoryTracker: () => <div data-history-tracker="true" />,
}));

vi.mock("../src/components/navigation/AppShell", () => ({
  AppShell: ({
    navigationMode,
  }: {
    navigationMode?: "public" | "private";
  }) => <div data-app-shell="true" data-navigation-mode={navigationMode ?? "private"} />,
}));

vi.mock("../src/components/navigation/PublicAuthShell", async () => {
  const actual = await vi.importActual<typeof import("react-router-dom")>("react-router-dom");

  return {
    PublicAuthShell: () => (
      <div data-public-auth-shell="true">
        <actual.Outlet />
      </div>
    ),
  };
});

vi.mock("../src/components/auth/PublicOnlyRoute", () => ({
  PublicOnlyRoute: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("../src/components/auth/ProtectedRoute", () => ({
  ProtectedRoute: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("../src/modules/gym", () => ({
  GymRoutes: () => <main>Gym Routes</main>,
}));

vi.mock("../src/pages/analytics/AnalyticsPage", () => ({
  AnalyticsPage: () => <main>Analytics Page</main>,
}));

vi.mock("../src/pages/home/HomePage", () => ({
  HomePage: () => <main>Home Page</main>,
}));

vi.mock("../src/pages/history/PomodoroHistoryPage", () => ({
  PomodoroHistoryPage: () => <main>Pomodoro History Page</main>,
}));

vi.mock("../src/pages/landing/LandingPage", () => ({
  LandingPage: () => <main>Landing Page</main>,
}));

vi.mock("../src/pages/login/LoginPage", () => ({
  LoginPage: () => <main>Login Page</main>,
}));

vi.mock("../src/pages/signup/SignupPage", () => ({
  SignupPage: () => <main>Signup Page</main>,
}));

import App from "../src/App";

describe("App routing", () => {
  it("renders the login route inside the public auth shell and outside the app shell", () => {
    routerState.initialEntries = ["/login"];

    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('data-public-auth-shell="true"');
    expect(markup).toContain("Login Page");
    expect(markup).not.toContain('data-app-shell="true"');
  });

  it("renders public pomodoro routes in public navigation mode", () => {
    routerState.initialEntries = ["/pomodoro"];

    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('data-auth-recovery-banner="true"');
    expect(markup).toContain('data-app-shell="true" data-navigation-mode="public"');
    expect(markup).toContain("Home Page");
  });

  it("renders protected pomodoro routes in private navigation mode", () => {
    routerState.initialEntries = ["/pomodoro/analytics"];

    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('data-app-shell="true" data-navigation-mode="private"');
    expect(markup).toContain("Analytics Page");
  });
});
