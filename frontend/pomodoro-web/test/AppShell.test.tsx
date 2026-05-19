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

import { AppShell } from "@/components/navigation/AppShell";

function renderShellAt(pathname: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[pathname]}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/login" element={<main>Login</main>} />
          <Route path="/pomodoro" element={<main>Pomodoro</main>} />
          <Route path="/pomodoro/analytics" element={<main>Analytics</main>} />
          <Route path="/gym" element={<main>Gym Dashboard</main>} />
          <Route path="/gym/*" element={<main>Gym Nested</main>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("AppShell", () => {
  it("shows a shared back button on auth routes with a landing-page fallback", () => {
    const markup = renderShellAt("/login");

    expect(markup).toContain('data-back-button="true"');
    expect(markup).toContain('data-fallback-to="/"');
  });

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

    expect(markup).toContain('data-back-button="true"');
    expect(markup).toContain('data-fallback-to="/"');
  });

  it("hides the back button on the gym home route, including trailing slashes", () => {
    expect(renderShellAt("/gym/")).not.toContain('data-back-button="true"');
  });
});
