import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nProvider";
import { HomePage } from "@/pages/home/HomePage";

const authMocks = vi.hoisted(() => ({
  isAuthenticated: false,
}));

const timerCardMock = vi.hoisted(() => vi.fn(() => <div data-timer-card="true" />));

vi.mock("@/components/auth/useAuth", () => ({
  useAuth: () => ({
    isAuthenticated: authMocks.isAuthenticated,
  }),
}));

vi.mock("@/services/accountDataMigration", () => ({
  AUTH_DATA_MIGRATION_COMPLETED_EVENT: "performance-app-auth-data-migration-completed",
  consumeAuthDataMigrationReport: () => null,
}));

vi.mock("@/features/timer/TimerCard/TimeCard", () => ({
  TimerCard: timerCardMock,
}));

vi.mock("@/features/groups/CreateGroupModal", () => ({
  CreateGroupModal: () => null,
}));

vi.mock("@/services/pomodoroPersistence", () => ({
  createPomodoroGroup: vi.fn(),
  getCompletedPomodorosTodayCount: vi.fn(),
  getCurrentPomodoroDateKey: vi.fn(() => "2026-05-20"),
  getDailyGoalProgressToday: vi.fn(),
  getDailyPomodoroTarget: vi.fn(() => 8),
  getDefaultDailyPomodoroTarget: vi.fn(() => 8),
  getPomodoroTimezone: vi.fn(() => "UTC"),
  listPomodoroGroups: vi.fn(),
  setDailyPomodoroTarget: vi.fn((value: number) => value),
}));

const originalWindow = globalThis.window;

function mockWindow(language: string) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: vi.fn(() => null),
        setItem: vi.fn(),
      },
      navigator: { language },
    },
    writable: true,
  });
}

function renderHomePage(language: string) {
  mockWindow(language);

  return renderToStaticMarkup(
    <I18nProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </I18nProvider>,
  );
}

afterEach(() => {
  authMocks.isAuthenticated = false;
  timerCardMock.mockClear();

  if (originalWindow === undefined) {
    Reflect.deleteProperty(globalThis, "window");
    return;
  }

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: originalWindow,
    writable: true,
  });
});

describe("HomePage", () => {
  it("renders the new anonymous home disclosures and login-oriented tool routes in English", () => {
    const markup = renderHomePage("en-US");

    expect(markup).toContain("Sign in to unlock synced reports and streak tracking.");
    expect(markup).toContain(">Session setup<");
    expect(markup).toContain(
      "Adjust your daily target and choose which group this focus block belongs to.",
    );
    expect(markup).toContain(">History, report, and account<");
    expect(markup).toContain(
      "History stays local for now. Sign in when you want synced reports and account access.",
    );
    expect(markup).toContain(">remaining today<");
    expect(markup).toContain(">Loading<");
    expect(markup).toContain(">Loading groups<");
    expect(markup).toContain(
      "Fetching your saved groups so the next focus block can be filed correctly.",
    );
    expect(markup).toContain('href="/pomodoro/history"');
    expect(markup).toContain('href="/pomodoro/analytics">Report<');
    expect(markup).toContain('href="/login">Sign In<');
    expect(timerCardMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        persistenceMode: "anonymous",
      }),
    );
  });

  it("localizes the new home copy and authenticated tool routes in Portuguese", () => {
    authMocks.isAuthenticated = true;

    const markup = renderHomePage("pt-BR");

    expect(markup).toContain("Suas sessões e relatórios ficam sincronizados com a conta.");
    expect(markup).toContain(">Configuração da sessão<");
    expect(markup).toContain(
      "Ajuste sua meta diária e escolha a qual grupo este bloco de foco pertence.",
    );
    expect(markup).toContain(">Histórico, relatório e conta<");
    expect(markup).toContain(
      "Revise sessões salvas, abra as análises ou volte para a área da conta.",
    );
    expect(markup).toContain(">faltam hoje<");
    expect(markup).toContain('href="/pomodoro/history">Histórico<');
    expect(markup).toContain('href="/pomodoro/analytics">Relatório<');
    expect(markup).toContain('href="/">Conta<');
    expect(timerCardMock.mock.calls[0]?.[0]).toEqual(
      expect.objectContaining({
        persistenceMode: "authenticated",
      }),
    );
  });
});
