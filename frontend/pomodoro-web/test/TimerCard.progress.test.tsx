import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nProvider } from "@/i18n/I18nProvider";
import { TimerCard } from "@/features/timer/TimerCard/TimeCard";

const originalWindow = globalThis.window;

function mockWindow(language: string = "en-US") {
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

describe("TimerCard daily progress", () => {
  it("renders the new daily target summary with the minimum visible progress fill", () => {
    mockWindow();

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <TimerCard groupId="group-1" completedTodayCount={1} dailyTarget={24} />
      </I18nProvider>,
    );

    expect(markup).toContain(">Daily target<");
    expect(markup).toContain(">1 / 24 focus sessions<");
    expect(markup).toContain(">23 remaining today<");
    expect(markup).toContain('width:8%');
  });

  it("caps the progress fill at 100 percent and never shows negative remaining sessions", () => {
    mockWindow();

    const markup = renderToStaticMarkup(
      <I18nProvider>
        <TimerCard groupId="group-1" completedTodayCount={10} dailyTarget={8} />
      </I18nProvider>,
    );

    expect(markup).toContain(">10 / 8 focus sessions<");
    expect(markup).toContain(">0 remaining today<");
    expect(markup).toContain('width:100%');
  });
});
