import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { LanguageSelector } from "@/components/LanguageSelector";
import { BackButton } from "@/components/navigation/BackButton";
import { CreateGroupModal } from "@/features/groups/CreateGroupModal";
import { I18nProvider } from "@/i18n/I18nProvider";
import { useI18n } from "@/i18n/useI18n";

type MockWindowOptions = {
  browserLanguage: string;
  storedLanguage?: "en" | "pt-BR";
};

const originalWindow = globalThis.window;

function mockWindow({ browserLanguage, storedLanguage }: MockWindowOptions) {
  const localStorage = {
    getItem: vi.fn((key: string) => (key === "app.language" ? storedLanguage ?? null : null)),
    setItem: vi.fn(),
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage,
      navigator: { language: browserLanguage },
    },
    writable: true,
  });
}

function I18nFormattingProbe() {
  const { formatDuration, formatList } = useI18n();

  return (
    <div>
      <span>{formatDuration(45)}</span>
      <span>{formatDuration(120)}</span>
      <span>{formatDuration(125.2)}</span>
      <span>{formatDuration(-2.4)}</span>
      <span>{formatList(["Chest", "Back"], { type: "conjunction" })}</span>
    </div>
  );
}

function AuthMigrationMessageProbe() {
  const { t } = useI18n();

  return (
    <div>
      <span>
        {t("authMigration.success", {
          pomodoroGroups: 2,
          pomodoroSessions: 5,
          gymRecords: 1,
        })}
      </span>
      <span>
        {t("authMigration.partial", {
          pomodoroGroups: 2,
          pomodoroSessions: 5,
          gymRecords: 1,
          conflicts: 3,
          failures: 1,
        })}
      </span>
    </div>
  );
}

function TimerRecommendationProbe() {
  const { t } = useI18n();

  return (
    <div>
      <span>
        {t("pomodoro.timer.recommendation.short", {
          completed: 1,
          interval: 4,
          mode: t("pomodoro.timer.short"),
        })}
      </span>
      <span>
        {t("pomodoro.timer.recommendation.long", {
          completed: 4,
          interval: 4,
          mode: t("pomodoro.timer.long"),
        })}
      </span>
      <span>
        {t("pomodoro.timer.recommendation.override", {
          currentMode: t("pomodoro.timer.pomodoro"),
          suggestedMode: t("pomodoro.timer.short"),
        })}
      </span>
    </div>
  );
}

function TimerCompletionAlertProbe() {
  const { t } = useI18n();

  return (
    <div>
      <span>
        {t("pomodoro.timer.alert.completed.title", {
          session: t("pomodoro.timer.short"),
        })}
      </span>
      <span>
        {t("pomodoro.timer.alert.completed.body", {
          session: t("pomodoro.timer.short"),
        })}
      </span>
    </div>
  );
}

function TimerSwitchingMessagesProbe() {
  const { t } = useI18n();

  return (
    <div>
      <span>{t("pomodoro.timer.switching.completed")}</span>
      <span>{t("pomodoro.timer.switching.partial")}</span>
      <span>{t("pomodoro.timer.alert.switchError")}</span>
    </div>
  );
}

function GymDashboardMessagesProbe() {
  const { t } = useI18n();

  return (
    <div>
      <span>{t("gym.dashboard.resumeTitle", { day: "Upper A" })}</span>
      <span>{t("gym.dashboard.quickAccessSubtitle")}</span>
      <span>{t("gym.dashboard.completeDayAction")}</span>
    </div>
  );
}

function LoginErrorMessagesProbe() {
  const { t } = useI18n();

  return (
    <div>
      <span>{t("login.errors.validation")}</span>
      <span>{t("login.errors.sessionSetup")}</span>
    </div>
  );
}

afterEach(() => {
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

describe("i18n UI wiring", () => {
  it("renders the language selector in Portuguese when the browser prefers pt-BR", () => {
    mockWindow({ browserLanguage: "pt-BR" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <LanguageSelector />
      </I18nProvider>,
    );

    expect(markup).toContain('aria-label="Idioma"');
    expect(markup).toContain('aria-label="Inglês"');
    expect(markup).toContain('aria-label="Português (Brasil)"');
    expect(markup).toContain('aria-pressed="true">PT-BR<');
  });

  it("keeps the saved language preference over the browser locale", () => {
    mockWindow({ browserLanguage: "pt-BR", storedLanguage: "en" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <LanguageSelector />
      </I18nProvider>,
    );

    expect(markup).toContain('aria-label="Language"');
    expect(markup).toContain('aria-label="English"');
    expect(markup).toContain('aria-label="Portuguese (Brazil)"');
    expect(markup).toContain('aria-pressed="true">EN<');
  });

  it("localizes the create-group modal accessible copy", () => {
    mockWindow({ browserLanguage: "pt-BR" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <CreateGroupModal isOpen onClose={vi.fn()} onCreate={vi.fn()} />
      </I18nProvider>,
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-label="Criar grupo"');
    expect(markup).toContain(">Novo grupo<");
    expect(markup).toContain('aria-label="Fechar"');
    expect(markup).toContain('placeholder="Exemplo: Estudos, Trabalho..."');
  });

  it("localizes the shared back button label and accessible name", () => {
    mockWindow({ browserLanguage: "pt-BR" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <MemoryRouter>
          <BackButton fallbackTo="/" />
        </MemoryRouter>
      </I18nProvider>,
    );

    expect(markup).toContain('aria-label="Voltar"');
    expect(markup).toContain(">Voltar<");
  });

  it("exposes the new login validation and session-setup error copy in both languages", () => {
    mockWindow({ browserLanguage: "en-US" });

    const englishMarkup = renderToStaticMarkup(
      <I18nProvider>
        <LoginErrorMessagesProbe />
      </I18nProvider>,
    );

    expect(englishMarkup).toContain("Review your email and password and try again.");
    expect(englishMarkup).toContain(
      "We signed you in, but could not establish your session. Try again."
    );

    mockWindow({ browserLanguage: "pt-BR" });

    const portugueseMarkup = renderToStaticMarkup(
      <I18nProvider>
        <LoginErrorMessagesProbe />
      </I18nProvider>,
    );

    expect(portugueseMarkup).toContain("Revise seu e-mail e sua senha e tente novamente.");
    expect(portugueseMarkup).toContain(
      "Seu login foi aceito, mas a sess\u00e3o n\u00e3o p\u00f4de ser iniciada. Tente novamente."
    );
  });

  it("exposes the new duration and list formatting helpers to UI consumers", () => {
    mockWindow({ browserLanguage: "en-US" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <I18nFormattingProbe />
      </I18nProvider>,
    );

    expect(markup).toContain(">45m<");
    expect(markup).toContain(">2h<");
    expect(markup).toContain(">2h 5m<");
    expect(markup).toContain(">0m<");
    expect(markup).toContain(">Chest and Back<");
  });

  it("localizes auth migration notices with interpolated recovery counts", () => {
    mockWindow({ browserLanguage: "pt-BR" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <AuthMigrationMessageProbe />
      </I18nProvider>,
    );

    expect(markup).toContain(
      "Seus dados anônimos foram importados para esta conta: 2 grupos de pomodoro, 5 sessões de pomodoro e 1 registros da academia.",
    );
    expect(markup).toContain(
      "Foi possível importar parte dos seus dados: 2 grupos de pomodoro, 5 sessões de pomodoro e 1 registros da academia. 3 conflitos foram ignorados e 1 etapas ainda precisam de atenção.",
    );
  });

  it("localizes timer break recommendation messages with interpolated mode labels", () => {
    mockWindow({ browserLanguage: "pt-BR" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <TimerRecommendationProbe />
      </I18nProvider>,
    );

    expect(markup).toContain(
      "Próxima etapa: Pausa curta. Você concluiu 1 sessão de foco, então o ciclo segue com uma recuperação curta antes do próximo bloco.",
    );
    expect(markup).toContain(
      "Próxima etapa: Pausa longa. Você concluiu 4 sessões de foco, então a cadência de 4 sessões prepara uma recuperação mais longa.",
    );
    expect(markup).toContain(
      "Override manual ativo: Pomodoro selecionado. A recomendação do ciclo para esta etapa continua sendo Pausa curta.",
    );
  });

  it("localizes timer completion notification copy with the recovered session label", () => {
    mockWindow({ browserLanguage: "pt-BR" });

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <TimerCompletionAlertProbe />
      </I18nProvider>,
    );

    expect(markup).toContain(">Pausa curta concluído<");
    expect(markup).toContain(">Pausa curta terminou. Hora de trocar de etapa.<");
  });

  it("localizes timer mode-switch save status and fallback alert copy", () => {
    mockWindow({ browserLanguage: "en-US" });

    const englishMarkup = renderToStaticMarkup(
      <I18nProvider>
        <TimerSwitchingMessagesProbe />
      </I18nProvider>,
    );

    expect(englishMarkup).toContain(">Saving completed session before switching...<");
    expect(englishMarkup).toContain(">Saving current session before switching...<");
    expect(englishMarkup).toContain(
      ">Could not switch modes because the current session was not saved. Your focus session was paused to preserve progress.<",
    );

    mockWindow({ browserLanguage: "pt-BR" });

    const portugueseMarkup = renderToStaticMarkup(
      <I18nProvider>
        <TimerSwitchingMessagesProbe />
      </I18nProvider>,
    );

    expect(portugueseMarkup).toContain(">Salvando sessao concluida antes de trocar de modo...<");
    expect(portugueseMarkup).toContain(">Salvando sessao atual antes de trocar de modo...<");
    expect(portugueseMarkup).toContain(
      ">Nao foi possivel trocar de modo porque a sessao atual nao foi salva. Sua sessao de foco foi pausada para preservar o progresso.<",
    );
  });

  it("localizes the new gym dashboard action copy in both languages", () => {
    mockWindow({ browserLanguage: "en-US" });

    const englishMarkup = renderToStaticMarkup(
      <I18nProvider>
        <GymDashboardMessagesProbe />
      </I18nProvider>,
    );

    expect(englishMarkup).toContain(">Resume Upper A<");
    expect(englishMarkup).toContain(
      ">Analytics, history, recovery, and setup stay close without competing with the main workout action.<",
    );
    expect(englishMarkup).toContain(">Fix program<");

    mockWindow({ browserLanguage: "pt-BR" });

    const portugueseMarkup = renderToStaticMarkup(
      <I18nProvider>
        <GymDashboardMessagesProbe />
      </I18nProvider>,
    );

    expect(portugueseMarkup).toContain(">Retomar Upper A<");
    expect(portugueseMarkup).toContain(
      ">Analytics, histórico, recuperação e configuração ficam por perto sem competir com a ação principal do treino.<",
    );
    expect(portugueseMarkup).toContain(">Corrigir programa<");
  });
});
