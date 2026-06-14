import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) =>
      (
        {
          "shell.pomodoro": "Pomodoro",
          "landing.title": "Focus Console",
          "login.title": "Login",
          "signup.title": "Sign up",
        } as Record<string, string>
      )[key] ?? key,
  }),
}));

import { PublicAuthShell } from "@/components/navigation/PublicAuthShell";

function renderShellAt(pathname: string) {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[pathname]}>
      <Routes>
        <Route element={<PublicAuthShell />}>
          <Route path="/login" element={<main>Login Page</main>} />
          <Route path="/signup" element={<main>Signup Page</main>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("PublicAuthShell", () => {
  it("links login users to sign up", () => {
    const markup = renderShellAt("/login");

    expect(markup).toContain("Focus Console");
    expect(markup).toContain('href="/signup"');
    expect(markup).toContain(">Sign up<");
    expect(markup).toContain("Login Page");
  });

  it("links signup users back to login", () => {
    const markup = renderShellAt("/signup");

    expect(markup).toContain('href="/login"');
    expect(markup).toContain(">Login<");
    expect(markup).toContain("Signup Page");
  });
});
