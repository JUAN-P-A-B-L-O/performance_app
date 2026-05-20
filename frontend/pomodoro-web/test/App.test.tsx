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

vi.mock("../src/components/LanguageSelector", () => ({
  LanguageSelector: () => <div data-language-selector="true" />,
}));

vi.mock("../src/components/navigation/NavigationHistoryTracker", () => ({
  NavigationHistoryTracker: () => <div data-history-tracker="true" />,
}));

vi.mock("../src/components/navigation/AppShell", () => ({
  AppShell: () => <div data-app-shell="true" />,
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
  it("renders the login route outside the shared app shell", () => {
    routerState.initialEntries = ["/login"];

    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain("Login Page");
    expect(markup).not.toContain('data-app-shell="true"');
  });

  it("renders pomodoro routes inside the shared app shell", () => {
    routerState.initialEntries = ["/pomodoro"];

    const markup = renderToStaticMarkup(<App />);

    expect(markup).toContain('data-app-shell="true"');
  });
});
