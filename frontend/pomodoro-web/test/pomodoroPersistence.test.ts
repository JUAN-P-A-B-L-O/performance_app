import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pomodorosApiMocks = vi.hoisted(() => ({
  finishPomodoro: vi.fn(),
  getPomodoroSession: vi.fn(),
  getCompletedTodayCount: vi.fn(),
  listPomodoroSessions: vi.fn(),
  startPomodoro: vi.fn(),
  updatePomodoroSession: vi.fn(),
  deletePomodoroSession: vi.fn(),
}));

const pomodoroGroupsApiMocks = vi.hoisted(() => ({
  createPomodoroGroup: vi.fn(),
  listPomodoroGroups: vi.fn(),
}));

const accountDataMigrationMocks = vi.hoisted(() => ({
  ensureAuthenticatedPomodoroGroupId: vi.fn(),
  getImportedPomodoroDailyGoalProgress: vi.fn(),
  getImportedPomodoroCompletedTodayCount: vi.fn(),
  listImportedPomodoroGroups: vi.fn(),
}));

const authStorageMocks = vi.hoisted(() => ({
  getAuth: vi.fn(),
}));

vi.mock("@/api/pomodoros.api", () => pomodorosApiMocks);
vi.mock("@/api/pomodoroGroups.api", () => pomodoroGroupsApiMocks);
vi.mock("@/services/accountDataMigration", () => accountDataMigrationMocks);
vi.mock("@/services/authStorage", () => authStorageMocks);

const ACTIVE_SESSION_KEY = "pomodoro.active-session.v1";
const ANONYMOUS_SESSIONS_KEY = "pomodoro.anonymous.sessions.v1";
const originalLocalStorage = globalThis.localStorage;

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

async function importPomodoroPersistence() {
  return import("@/services/pomodoroPersistence");
}

describe("finishPomodoroSession", () => {
  beforeEach(() => {
    vi.resetModules();
    pomodorosApiMocks.finishPomodoro.mockReset();
    pomodorosApiMocks.updatePomodoroSession.mockReset();
    accountDataMigrationMocks.getImportedPomodoroDailyGoalProgress.mockReset();
    authStorageMocks.getAuth.mockReset();
    authStorageMocks.getAuth.mockReturnValue(null);
  });

  it("derives a completed status from the corrected elapsed seconds when the follow-up update fails", async () => {
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify({
        sessionId: "session-6",
        groupId: "group-6",
        type: "POMODORO",
        startedAt: "2026-05-19T11:34:00.000Z",
        plannedMinutes: 25,
        mode: "authenticated",
      }),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.finishPomodoro.mockResolvedValue({
      id: "session-6",
      groupId: "group-6",
      type: "POMODORO",
      startedAt: "2026-05-19T11:34:00.000Z",
      finishedAt: "2026-05-19T12:00:00.000Z",
      elapsedSeconds: 1560,
      status: "COMPLETED",
    });
    pomodorosApiMocks.updatePomodoroSession.mockRejectedValue(new Error("write failed"));

    const { finishPomodoroSession } = await importPomodoroPersistence();
    const result = await finishPomodoroSession("session-6", "authenticated", 1500);

    expect(pomodorosApiMocks.finishPomodoro).toHaveBeenCalledWith("session-6");
    expect(pomodorosApiMocks.updatePomodoroSession).toHaveBeenCalledWith("session-6", {
      elapsedSeconds: 1500,
    });
    expect(result).toEqual({
      id: "session-6",
      groupId: "group-6",
      type: "POMODORO",
      startedAt: "2026-05-19T11:34:00.000Z",
      finishedAt: "2026-05-19T12:00:00.000Z",
      elapsedSeconds: 1500,
      status: "COMPLETED",
    });
    expect(localStorage.removeItem).toHaveBeenCalledWith(ACTIVE_SESSION_KEY);
  });
});

describe("getDailyGoalProgressToday", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-19T12:00:00.000Z"));
    pomodorosApiMocks.listPomodoroSessions.mockReset();
    accountDataMigrationMocks.getImportedPomodoroDailyGoalProgress.mockReset();
    authStorageMocks.getAuth.mockReset();
    authStorageMocks.getAuth.mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();

    if (originalLocalStorage === undefined) {
      Reflect.deleteProperty(globalThis, "localStorage");
      return;
    }

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalLocalStorage,
      writable: true,
    });
  });

  it("counts partial anonymous focus sessions toward daily goal progress after the threshold", async () => {
    const localStorage = createStorage({
      [ANONYMOUS_SESSIONS_KEY]: JSON.stringify([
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
      ]),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    const { getDailyGoalProgressToday } = await importPomodoroPersistence();

    await expect(getDailyGoalProgressToday("anonymous", "UTC")).resolves.toBe(1.4);
  });

  it("adds imported progress to authenticated daily goal progress", async () => {
    authStorageMocks.getAuth.mockReturnValue({
      user: { id: "user-1" },
      token: "token",
    });
    pomodorosApiMocks.listPomodoroSessions.mockResolvedValue([
      {
        id: "focus-partial",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T10:00:00.000Z",
        finishedAt: "2026-05-19T10:12:30.000Z",
        elapsedSeconds: 750,
        status: "PARTIAL",
      },
    ]);
    accountDataMigrationMocks.getImportedPomodoroDailyGoalProgress.mockReturnValue(1);

    const { getDailyGoalProgressToday } = await importPomodoroPersistence();
    const result = await getDailyGoalProgressToday("authenticated", "UTC");

    expect(pomodorosApiMocks.listPomodoroSessions).toHaveBeenCalledWith({
      startDate: "2026-05-19",
      endDate: "2026-05-19",
      timezone: "UTC",
      type: "POMODORO",
    });
    expect(accountDataMigrationMocks.getImportedPomodoroDailyGoalProgress).toHaveBeenCalledWith(
      "user-1",
      "UTC",
    );
    expect(result).toBe(1.5);
  });
});

describe("getRecoveredPomodoroSession", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-19T12:00:00.000Z"));
    pomodorosApiMocks.finishPomodoro.mockReset();
    pomodorosApiMocks.getPomodoroSession.mockReset();
    pomodorosApiMocks.getCompletedTodayCount.mockReset();
    pomodorosApiMocks.listPomodoroSessions.mockReset();
    pomodorosApiMocks.startPomodoro.mockReset();
    pomodorosApiMocks.updatePomodoroSession.mockReset();
    pomodorosApiMocks.deletePomodoroSession.mockReset();
    pomodoroGroupsApiMocks.createPomodoroGroup.mockReset();
    pomodoroGroupsApiMocks.listPomodoroGroups.mockReset();
    accountDataMigrationMocks.ensureAuthenticatedPomodoroGroupId.mockReset();
    accountDataMigrationMocks.getImportedPomodoroDailyGoalProgress.mockReset();
    accountDataMigrationMocks.getImportedPomodoroCompletedTodayCount.mockReset();
    accountDataMigrationMocks.listImportedPomodoroGroups.mockReset();
    authStorageMocks.getAuth.mockReset();
    authStorageMocks.getAuth.mockReturnValue(null);
  });

  afterEach(() => {
    vi.useRealTimers();

    if (originalLocalStorage === undefined) {
      Reflect.deleteProperty(globalThis, "localStorage");
      return;
    }

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalLocalStorage,
      writable: true,
    });
  });

  it("recovers from partial active session payloads by falling back to the stored session", async () => {
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify({
        sessionId: "session-1",
        type: "POMODORO",
        startedAt: "not-a-date",
        mode: "invalid",
      }),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.getPomodoroSession
      .mockRejectedValueOnce(new Error("missing anonymous session"))
      .mockResolvedValueOnce({
        id: "session-1",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        finishedAt: undefined,
        elapsedSeconds: 300,
        status: undefined,
      });

    const { getRecoveredPomodoroSession } = await importPomodoroPersistence();
    const result = await getRecoveredPomodoroSession();

    expect(pomodorosApiMocks.getPomodoroSession).toHaveBeenNthCalledWith(1, "session-1");
    expect(pomodorosApiMocks.getPomodoroSession).toHaveBeenNthCalledWith(2, "session-1");
    expect(result).toEqual({
      state: "paused",
      activeSession: {
        sessionId: "session-1",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        plannedMinutes: 25,
        mode: "authenticated",
        state: "paused",
        accumulatedElapsedSeconds: 300,
      },
      session: {
        id: "session-1",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        finishedAt: undefined,
        elapsedSeconds: 300,
        status: undefined,
      },
      elapsedSeconds: 300,
      remainingSeconds: 1200,
    });
    expect(localStorage.setItem).toHaveBeenCalledWith(
      ACTIVE_SESSION_KEY,
      JSON.stringify({
        sessionId: "session-1",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        plannedMinutes: 25,
        mode: "authenticated",
        state: "paused",
        accumulatedElapsedSeconds: 300,
      }),
    );
  });

  it("restores a still-running session with recalculated remaining time", async () => {
    const activeSession = {
      sessionId: "session-2",
      groupId: "group-1",
      type: "POMODORO",
      startedAt: "2026-05-19T11:50:00.000Z",
      plannedMinutes: 25,
      mode: "authenticated" as const,
    };
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify(activeSession),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.getPomodoroSession.mockResolvedValue({
      id: "session-2",
      groupId: "group-1",
      type: "POMODORO",
      startedAt: "2026-05-19T11:50:00.000Z",
      finishedAt: undefined,
      elapsedSeconds: undefined,
      status: undefined,
    });

    const { getRecoveredPomodoroSession } = await importPomodoroPersistence();
    const result = await getRecoveredPomodoroSession();

    expect(pomodorosApiMocks.getPomodoroSession).toHaveBeenCalledWith("session-2");
    expect(result).toEqual({
      state: "running",
      activeSession,
      session: {
        id: "session-2",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        finishedAt: undefined,
        elapsedSeconds: undefined,
        status: undefined,
      },
      elapsedSeconds: 600,
      remainingSeconds: 900,
    });
    expect(localStorage.setItem).toHaveBeenCalledWith(
      ACTIVE_SESSION_KEY,
      JSON.stringify(activeSession),
    );
  });

  it("clears the active marker when the stored session was already completed", async () => {
    const activeSession = {
      sessionId: "session-3",
      groupId: "group-1",
      type: "POMODORO",
      startedAt: "2026-05-19T11:35:00.000Z",
      plannedMinutes: 25,
      mode: "authenticated" as const,
    };
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify(activeSession),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.getPomodoroSession.mockResolvedValue({
      id: "session-3",
      groupId: "group-1",
      type: "POMODORO",
      startedAt: "2026-05-19T11:35:00.000Z",
      finishedAt: "2026-05-19T12:00:00.000Z",
      elapsedSeconds: 1500,
      status: "COMPLETED",
    });

    const { getRecoveredPomodoroSession } = await importPomodoroPersistence();
    const result = await getRecoveredPomodoroSession();

    expect(result).toEqual({
      state: "completed",
      activeSession,
      session: {
        id: "session-3",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:35:00.000Z",
        finishedAt: "2026-05-19T12:00:00.000Z",
        elapsedSeconds: 1500,
        status: "COMPLETED",
      },
      elapsedSeconds: 1500,
    });
    expect(localStorage.removeItem).toHaveBeenCalledWith(ACTIVE_SESSION_KEY);
  });

  it("finishes overdue running sessions during recovery", async () => {
    const activeSession = {
      sessionId: "session-4",
      groupId: "group-2",
      type: "POMODORO",
      startedAt: "2026-05-19T11:34:00.000Z",
      plannedMinutes: 25,
      mode: "authenticated" as const,
    };
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify(activeSession),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.getPomodoroSession.mockResolvedValue({
      id: "session-4",
      groupId: "group-2",
      type: "POMODORO",
      startedAt: "2026-05-19T11:34:00.000Z",
      finishedAt: undefined,
      elapsedSeconds: undefined,
      status: undefined,
    });
    pomodorosApiMocks.finishPomodoro.mockResolvedValue({
      id: "session-4",
      groupId: "group-2",
      type: "POMODORO",
      startedAt: "2026-05-19T11:34:00.000Z",
      finishedAt: "2026-05-19T12:00:00.000Z",
      elapsedSeconds: 1560,
      status: "COMPLETED",
    });

    const { getRecoveredPomodoroSession } = await importPomodoroPersistence();
    const result = await getRecoveredPomodoroSession();

    expect(pomodorosApiMocks.finishPomodoro).toHaveBeenCalledWith("session-4");
    expect(result).toEqual({
      state: "completed",
      activeSession,
      session: {
        id: "session-4",
        groupId: "group-2",
        type: "POMODORO",
        startedAt: "2026-05-19T11:34:00.000Z",
        finishedAt: "2026-05-19T12:00:00.000Z",
        elapsedSeconds: 1560,
        status: "COMPLETED",
      },
      elapsedSeconds: 1560,
    });
    expect(localStorage.removeItem).toHaveBeenCalledWith(ACTIVE_SESSION_KEY);
  });

  it("restores paused sessions using accumulated elapsed time without finishing them", async () => {
    const activeSession = {
      sessionId: "session-5",
      groupId: "group-3",
      type: "POMODORO",
      startedAt: "2026-05-19T11:50:00.000Z",
      plannedMinutes: 25,
      mode: "authenticated" as const,
      state: "paused" as const,
      accumulatedElapsedSeconds: 600,
    };
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify(activeSession),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.getPomodoroSession.mockResolvedValue({
      id: "session-5",
      groupId: "group-3",
      type: "POMODORO",
      startedAt: "2026-05-19T11:50:00.000Z",
      finishedAt: undefined,
      elapsedSeconds: undefined,
      status: undefined,
    });

    const { getRecoveredPomodoroSession } = await importPomodoroPersistence();
    const result = await getRecoveredPomodoroSession();

    expect(pomodorosApiMocks.finishPomodoro).not.toHaveBeenCalled();
    expect(result).toEqual({
      state: "paused",
      activeSession,
      session: {
        id: "session-5",
        groupId: "group-3",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        finishedAt: undefined,
        elapsedSeconds: undefined,
        status: undefined,
      },
      elapsedSeconds: 600,
      remainingSeconds: 900,
    });
    expect(localStorage.setItem).toHaveBeenCalledWith(
      ACTIVE_SESSION_KEY,
      JSON.stringify(activeSession),
    );
  });

  it("does not retry authenticated recovery when auth is unavailable", async () => {
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify({
        sessionId: "session-6",
        groupId: "group-6",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        plannedMinutes: 25,
        mode: "authenticated",
      }),
      [ANONYMOUS_SESSIONS_KEY]: JSON.stringify([]),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    pomodorosApiMocks.getPomodoroSession.mockRejectedValue(new Error("remote unavailable"));

    const { getRecoveredPomodoroSession } = await importPomodoroPersistence();
    await expect(getRecoveredPomodoroSession()).resolves.toBeNull();

    expect(pomodorosApiMocks.getPomodoroSession).not.toHaveBeenCalled();
    expect(localStorage.removeItem).toHaveBeenCalledWith(ACTIVE_SESSION_KEY);
  });
});

describe("resolvePomodoroPersistenceMode", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("maps authentication state to the matching persistence mode", async () => {
    const { resolvePomodoroPersistenceMode } = await importPomodoroPersistence();

    expect(resolvePomodoroPersistenceMode(true)).toBe("authenticated");
    expect(resolvePomodoroPersistenceMode(false)).toBe("anonymous");
  });
});

describe("daily pomodoro target persistence", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    if (originalLocalStorage === undefined) {
      Reflect.deleteProperty(globalThis, "localStorage");
      return;
    }

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalLocalStorage,
      writable: true,
    });
  });

  it("falls back to the default target when the stored value is invalid", async () => {
    const localStorage = createStorage({
      "pomodoro.daily-target.v1": "abc",
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    const { getDailyPomodoroTarget, getDefaultDailyPomodoroTarget } = await importPomodoroPersistence();

    expect(getDailyPomodoroTarget()).toBe(getDefaultDailyPomodoroTarget());
  });

  it("rounds and clamps the persisted target to the supported range", async () => {
    const localStorage = createStorage();

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    const { getDailyPomodoroTarget, setDailyPomodoroTarget } = await importPomodoroPersistence();

    expect(setDailyPomodoroTarget(24.6)).toBe(24);
    expect(localStorage.setItem).toHaveBeenCalledWith("pomodoro.daily-target.v1", "24");

    localStorage.getItem.mockReturnValue("0");
    expect(getDailyPomodoroTarget()).toBe(1);
  });
});

describe("anonymous session recovery", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-19T12:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();

    if (originalLocalStorage === undefined) {
      Reflect.deleteProperty(globalThis, "localStorage");
      return;
    }

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: originalLocalStorage,
      writable: true,
    });
  });

  it("finishes anonymous sessions that only exist in the active snapshot", async () => {
    const localStorage = createStorage({
      [ACTIVE_SESSION_KEY]: JSON.stringify({
        sessionId: "session-7",
        groupId: "group-7",
        type: "POMODORO",
        startedAt: "2026-05-19T11:55:00.000Z",
        plannedMinutes: 25,
        mode: "anonymous",
        state: "paused",
        accumulatedElapsedSeconds: 0,
      }),
      [ANONYMOUS_SESSIONS_KEY]: JSON.stringify([]),
    });

    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: localStorage,
      writable: true,
    });

    const { finishPomodoroSession } = await importPomodoroPersistence();
    const result = await finishPomodoroSession("session-7", "anonymous", 300);

    expect(result).toEqual({
      id: "session-7",
      groupId: "group-7",
      type: "POMODORO",
      startedAt: "2026-05-19T11:55:00.000Z",
      finishedAt: "2026-05-19T12:00:00.000Z",
      elapsedSeconds: 300,
      status: "PARTIAL",
    });
    expect(localStorage.setItem).toHaveBeenCalledWith(
      ANONYMOUS_SESSIONS_KEY,
      JSON.stringify([result]),
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith(ACTIVE_SESSION_KEY);
  });
});
