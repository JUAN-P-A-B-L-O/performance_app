import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../src/components/navigation/BackButton", () => ({
  BackButton: ({ fallbackTo }: { fallbackTo: string }) => (
    <div data-back-button="true" data-fallback-to={fallbackTo}>
      Back
    </div>
  ),
}));

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => ({
    isAuthenticated: false,
  }),
}));

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) =>
      (
        {
          "shell.pomodoro": "Pomodoro",
          "shell.gym": "Gym",
          "shell.more": "More",
          "shell.primaryNavigation": "Primary navigation",
          "shell.nav.timer": "Timer",
          "pomodoro.header.brand": "Focus Console",
          "pomodoro.header.history": "History",
          "pomodoro.header.report": "Report",
          "pomodoro.header.signIn": "Sign In",
          "gym.nav.dashboard": "Dashboard",
          "gym.nav.analytics": "Analytics",
          "gym.nav.workouts": "Workouts",
          "gym.nav.exercises": "Exercises",
          "gym.nav.nutrition": "Nutrition",
          "gym.nav.body": "Body",
          "gym.nav.recovery": "Recovery",
          "gym.nav.goals": "Goals",
          "gym.nav.programs": "Programs",
          "gym.nav.settings": "Settings",
        } as Record<string, string>
      )[key] ?? key,
  }),
}));

import { AppShell } from "@/components/navigation/AppShell";

function renderShellAt(pathname: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[pathname]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/pomodoro" element={<main>Pomodoro</main>} />
          <Route path="/pomodoro/history" element={<main>History</main>} />
          <Route path="/pomodoro/analytics" element={<main>Analytics</main>} />
          <Route path="/gym" element={<main>Gym Dashboard</main>} />
          <Route path="/gym/*" element={<main>Gym Nested</main>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("AppShell", () => {
  it("routes nested pomodoro pages back to the pomodoro home", () => {
    const markup = renderShellAt("/pomodoro/analytics");

    expect(markup).toContain('data-back-button="true"');
    expect(markup).toContain('data-fallback-to="/pomodoro"');
  });

  it("routes nested gym pages back to the gym dashboard", () => {
    const markup = renderShellAt("/gym/workouts/workout-1");

    expect(markup).toContain('data-back-button="true"');
    expect(markup).toContain('data-fallback-to="/gym"');
  });

  it("shows the back button on the pomodoro home route with a landing-page fallback", () => {
    const markup = renderShellAt("/pomodoro");

    expect(markup).not.toContain('data-back-button="true"');
    expect(markup).toContain("Focus Console");
    expect(markup).toContain('href="/login"');
    expect(markup).toContain('aria-label="Primary navigation"');
  });

  it("hides the back button on the gym home route, including trailing slashes", () => {
    expect(renderShellAt("/gym/")).not.toContain('data-back-button="true"');
  });

  it("uses the goals title and gym fallback on nested gym goals routes", () => {
    const markup = renderShellAt("/gym/goals");

    expect(markup).toContain('data-back-button="true"');
    expect(markup).toContain('data-fallback-to="/gym"');
    expect(markup).toContain(">Goals<");
    expect(markup).toContain(">More<");
  });
});
