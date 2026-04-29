import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";
import type { I18nContextValue } from "@/i18n/I18nContext";

function createContextValue(overrides: Partial<I18nContextValue> = {}): I18nContextValue {
  return {
    language: "pt-BR",
    setLanguage: () => undefined,
    t: (key) => {
      if (key === "errorBoundary.title") {
        return "Algo deu errado";
      }

      if (key === "errorBoundary.body") {
        return "Atualize a página. Se isso continuar, verifique o console do navegador.";
      }

      return key;
    },
    formatDate: () => "",
    formatDateTime: () => "",
    formatNumber: () => "",
    formatDuration: () => "",
    formatList: (values) => values.join(", "),
    translateValue: (_, value) => value,
    ...overrides,
  };
}

describe("AppErrorBoundary", () => {
  it("renders translated fallback copy when an i18n context is available", () => {
    const boundary = new AppErrorBoundary({ children: null });
    boundary.state = { hasError: true };
    boundary.context = createContextValue();

    const markup = renderToStaticMarkup(boundary.render() as ReactElement);

    expect(markup).toContain("Algo deu errado");
    expect(markup).toContain("Atualize a página. Se isso continuar, verifique o console do navegador.");
  });

  it("falls back to the default English copy without context", () => {
    const boundary = new AppErrorBoundary({ children: null });
    boundary.state = { hasError: true };
    boundary.context = null;

    const markup = renderToStaticMarkup(boundary.render() as ReactElement);

    expect(markup).toContain("Something went wrong");
    expect(markup).toContain("Refresh the page. If this keeps happening, check the browser console.");
  });
});
