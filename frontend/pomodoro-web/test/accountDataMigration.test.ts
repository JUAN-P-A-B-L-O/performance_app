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

describe("getImportedPomodoroDailyGoalProgress", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-19T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();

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

  it("counts imported partial focus sessions toward progress only when they meet the new threshold", async () => {
    const localStorage = createStorage({
      "pomodoro.user.user-1.imported-sessions.v1": JSON.stringify([
        {
          id: "focus-complete",
          groupId: "group-1",
          type: "POMODORO",
          startedAt: "2026-05-19T10:00:00.000Z",
          finishedAt: "2026-05-19T10:25:00.000Z",
          elapsedSeconds: 1500,
          status: "COMPLETED",
        },
        {
          id: "focus-partial",
          groupId: "group-1",
          type: "POMODORO",
          startedAt: "2026-05-19T11:00:00.000Z",
          finishedAt: "2026-05-19T11:10:00.000Z",
          elapsedSeconds: 600,
          status: "PARTIAL",
        },
        {
          id: "focus-too-short",
          groupId: "group-1",
          type: "POMODORO",
          startedAt: "2026-05-19T11:30:00.000Z",
          finishedAt: "2026-05-19T11:33:00.000Z",
          elapsedSeconds: 180,
          status: "PARTIAL",
        },
        {
          id: "break-complete",
          groupId: "group-1",
          type: "SHORT_BREAK",
          startedAt: "2026-05-19T11:35:00.000Z",
          finishedAt: "2026-05-19T11:40:00.000Z",
          elapsedSeconds: 300,
          status: "COMPLETED",
        },
        {
          id: "yesterday-focus",
          groupId: "group-1",
          type: "POMODORO",
          startedAt: "2026-05-18T10:00:00.000Z",
          finishedAt: "2026-05-18T10:25:00.000Z",
          elapsedSeconds: 1500,
          status: "COMPLETED",
        },
      ]),
    });

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        localStorage,
      },
      writable: true,
    });

    const { getImportedPomodoroDailyGoalProgress } = await import("@/services/accountDataMigration");

    expect(getImportedPomodoroDailyGoalProgress("user-1", "UTC")).toBe(1.4);
  });
});
