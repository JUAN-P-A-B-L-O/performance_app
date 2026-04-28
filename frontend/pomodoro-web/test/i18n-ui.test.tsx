import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageSelector } from "@/components/LanguageSelector";
import { CreateGroupModal } from "@/features/groups/CreateGroupModal";
import { I18nProvider } from "@/i18n/I18nProvider";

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
});
