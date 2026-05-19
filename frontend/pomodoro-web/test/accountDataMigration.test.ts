import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const originalWindow = globalThis.window;

function createStorage(initialEntries: Record<string, string> = {}) {
  const store = new Map(Object.entries(initialEntries));

  return {
    getItem: vi.fn((key: string) => store.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store.set(key, value);
    }),
    removeItem: vi.fn((key: string) => {
      store.delete(key);
    }),
  };
}

describe("consumeAuthDataMigrationReport", () => {
  beforeEach(() => {
    vi.resetModules();
  });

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

  it("returns the stored report once and removes it from session storage", async () => {
    const report = {
      status: "partial",
      pomodoroGroupsImported: 2,
      pomodoroSessionsImported: 5,
      gymRecordsImported: 1,
      conflicts: 3,
      failures: 1,
    } as const;
    const sessionStorage = createStorage({
      "auth.dataMigration.report.v1": JSON.stringify(report),
    });

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        sessionStorage,
      },
      writable: true,
    });

    const { consumeAuthDataMigrationReport } = await import("@/services/accountDataMigration");

    expect(consumeAuthDataMigrationReport()).toEqual(report);
    expect(sessionStorage.removeItem).toHaveBeenCalledWith("auth.dataMigration.report.v1");
    expect(consumeAuthDataMigrationReport()).toBeNull();
  });
});
