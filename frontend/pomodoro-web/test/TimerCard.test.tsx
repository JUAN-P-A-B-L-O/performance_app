import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hookMocks = vi.hoisted(() => ({
  effects: [] as Array<() => void | (() => void)>,
  refs: [] as Array<{ current: unknown }>,
  setters: [] as Array<ReturnType<typeof vi.fn>>,
  stateIndex: 0,
  refIndex: 0,
}));

const persistenceMocks = vi.hoisted(() => ({
  finishPomodoroSession: vi.fn(),
  getRecoveredPomodoroSession: vi.fn(),
  startPomodoroSession: vi.fn(),
  updateActivePomodoroSession: vi.fn(),
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");

  return {
    ...actual,
    useEffect: vi.fn((effect: () => void | (() => void)) => {
      hookMocks.effects.push(effect);
    }),
    useEffectEvent: vi.fn(<T extends (...args: never[]) => unknown>(callback: T) => callback),
    useMemo: vi.fn(<T,>(factory: () => T) => factory()),
    useRef: vi.fn((initialValue: unknown) => {
      const ref = { current: initialValue };
      hookMocks.refs[hookMocks.refIndex++] = ref;
      return ref;
    }),
    useState: vi.fn(<T,>(initialValue: T) => {
      const index = hookMocks.stateIndex++;
      const setter = vi.fn();
      hookMocks.setters[index] = setter;
      return [initialValue, setter] as const;
    }),
  };
});

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string, values?: Record<string, string | number>) => {
      switch (key) {
        case "pomodoro.timer.alert.completed.body":
          return `${values?.session} finished. Time to switch.`;
        case "pomodoro.timer.alert.completed.title":
          return `${values?.session} complete`;
        case "pomodoro.timer.pomodoro":
          return "Pomodoro";
        case "pomodoro.timer.short":
          return "Short Break";
        case "pomodoro.timer.long":
          return "Long Break";
        case "pomodoro.timer.recovery.loading":
          return "RECOVERING...";
        case "pomodoro.timer.start":
          return "START";
        case "pomodoro.timer.pause":
          return "PAUSE";
        case "pomodoro.timer.resume":
          return "RESUME";
        case "pomodoro.timer.linked":
          return "Session linked to selected group";
        case "pomodoro.timer.unlinked":
          return "No group selected";
        case "pomodoro.timer.recovery.paused":
          return `Session paused. ${values?.time} remaining.`;
        case "pomodoro.timer.documentTitle.idle":
          return "Pomodoro";
        case "pomodoro.timer.documentTitle.running":
          return `${values?.time} - Pomodoro`;
        default:
          return key;
      }
    },
  }),
}));

vi.mock("@/services/pomodoroPersistence", () => persistenceMocks);

async function flushEffects() {
  for (const effect of hookMocks.effects) {
    effect();
  }

  await Promise.resolve();
  await Promise.resolve();
}

async function flushMicrotasks() {
  await Promise.resolve();
  await Promise.resolve();
}

describe("TimerCard recovery behavior", () => {
  beforeEach(() => {
    hookMocks.effects = [];
    hookMocks.refs = [];
    hookMocks.setters = [];
    hookMocks.stateIndex = 0;
    hookMocks.refIndex = 0;
    persistenceMocks.finishPomodoroSession.mockReset();
    persistenceMocks.getRecoveredPomodoroSession.mockReset();
    persistenceMocks.startPomodoroSession.mockReset();
    persistenceMocks.updateActivePomodoroSession.mockReset();
    vi.resetModules();
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-19T12:00:00.000Z"));

    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: {
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        documentElement: { setAttribute: vi.fn() },
        title: "",
        visibilityState: "visible",
      },
      writable: true,
    });

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        alert: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        clearInterval: vi.fn(),
        setInterval: vi.fn(() => 1),
        setTimeout,
      },
      writable: true,
    });

    Object.defineProperty(globalThis, "alert", {
      configurable: true,
      value: vi.fn(),
      writable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(globalThis, "alert");
    Reflect.deleteProperty(globalThis, "document");
    Reflect.deleteProperty(globalThis, "window");
  });

  it("recalculates remaining seconds for a recovered running session instead of trusting stale persisted time", async () => {
    persistenceMocks.getRecoveredPomodoroSession.mockResolvedValue({
      state: "running",
      activeSession: {
        sessionId: "session-running",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        plannedMinutes: 25,
        mode: "anonymous",
      },
      session: {
        id: "session-running",
        groupId: "group-1",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        finishedAt: undefined,
        elapsedSeconds: undefined,
        status: undefined,
      },
      elapsedSeconds: 600,
      remainingSeconds: 15,
    });

    const { TimerCard } = await import("@/features/timer/TimerCard/TimeCard");
    TimerCard({
      groupId: "group-1",
      persistenceMode: "anonymous",
      completedTodayCount: 0,
      dailyGoalProgress: 0,
      dailyTarget: 8,
    });

    await flushEffects();

    expect(hookMocks.setters[2]).toHaveBeenCalledWith(900);
    expect(hookMocks.setters[3]).toHaveBeenCalledWith(null);
    expect(hookMocks.setters[6]).toHaveBeenCalledWith({
      status: "running",
      elapsedSeconds: 600,
      remainingSeconds: 900,
    });
  });

  it("announces a recovered completed pomodoro exactly once and triggers the completion callback", async () => {
    const onPomodoroSaved = vi.fn();

    persistenceMocks.getRecoveredPomodoroSession.mockResolvedValue({
      state: "completed",
      activeSession: {
        sessionId: "session-complete",
        groupId: "group-9",
        type: "POMODORO",
        startedAt: "2026-05-19T11:35:00.000Z",
        plannedMinutes: 25,
        mode: "anonymous",
      },
      session: {
        id: "session-complete",
        groupId: "group-9",
        type: "POMODORO",
        startedAt: "2026-05-19T11:35:00.000Z",
        finishedAt: "2026-05-19T12:00:00.000Z",
        elapsedSeconds: 1500,
        status: "COMPLETED",
      },
      elapsedSeconds: 1500,
    });

    const { TimerCard } = await import("@/features/timer/TimerCard/TimeCard");
    TimerCard({
      groupId: "group-9",
      persistenceMode: "anonymous",
      completedTodayCount: 0,
      dailyGoalProgress: 0,
      dailyTarget: 8,
      onPomodoroSaved,
    });

    await flushEffects();

    expect(hookMocks.setters[3]).toHaveBeenNthCalledWith(1, null);
    expect(hookMocks.setters[3]).toHaveBeenNthCalledWith(2, {
      message: "Pomodoro finished. Time to switch.",
      sessionId: "session-complete",
    });
    expect(hookMocks.setters[6]).toHaveBeenCalledWith({
      status: "completed",
      elapsedSeconds: 1500,
    });
    expect(onPomodoroSaved).toHaveBeenCalledTimes(1);
  });

  it("restores a recovered paused session without restarting the countdown", async () => {
    persistenceMocks.getRecoveredPomodoroSession.mockResolvedValue({
      state: "paused",
      activeSession: {
        sessionId: "session-paused",
        groupId: "group-5",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        plannedMinutes: 25,
        mode: "anonymous",
        state: "paused",
        accumulatedElapsedSeconds: 600,
      },
      session: {
        id: "session-paused",
        groupId: "group-5",
        type: "POMODORO",
        startedAt: "2026-05-19T11:50:00.000Z",
        finishedAt: undefined,
        elapsedSeconds: undefined,
        status: undefined,
      },
      elapsedSeconds: 600,
      remainingSeconds: 900,
    });

    const { TimerCard } = await import("@/features/timer/TimerCard/TimeCard");
    TimerCard({
      groupId: "group-5",
      persistenceMode: "anonymous",
      completedTodayCount: 0,
      dailyGoalProgress: 0,
      dailyTarget: 8,
    });

    await flushEffects();

    expect(hookMocks.setters[2]).toHaveBeenCalledWith(900);
    expect(hookMocks.setters[1]).toHaveBeenCalledWith(false);
    expect(hookMocks.setters[6]).toHaveBeenCalledWith({
      status: "paused",
      elapsedSeconds: 600,
      remainingSeconds: 900,
    });
  });

  it("persists the active session as a mode switch before applying the requested mode", async () => {
    persistenceMocks.getRecoveredPomodoroSession.mockResolvedValue(null);
    persistenceMocks.finishPomodoroSession.mockResolvedValue({
      id: "session-switch",
      groupId: "group-7",
      type: "POMODORO",
      startedAt: "2026-05-19T11:53:00.000Z",
      finishedAt: "2026-05-19T12:00:00.000Z",
      elapsedSeconds: 420,
      status: "PARTIAL",
    });

    const { TimerCard } = await import("@/features/timer/TimerCard/TimeCard");
    const tree = TimerCard({
      groupId: "group-7",
      persistenceMode: "anonymous",
      completedTodayCount: 0,
      dailyGoalProgress: 0,
      dailyTarget: 8,
    });

    hookMocks.refs[0].current = {
      id: "session-switch",
      groupId: "group-7",
      mode: "anonymous",
      type: "POMODORO",
      startedAt: "2026-05-19T11:53:00.000Z",
      plannedMinutes: 25,
      state: "paused",
      accumulatedElapsedSeconds: 420,
      token: 0,
    };

    const shortModeButton = tree.props.children[0].props.children[1];
    shortModeButton.props.onClick();
    await flushMicrotasks();

    expect(persistenceMocks.finishPomodoroSession).toHaveBeenCalledWith(
      "session-switch",
      "anonymous",
      420,
    );
    expect(persistenceMocks.updateActivePomodoroSession).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-switch",
        state: "paused",
        accumulatedElapsedSeconds: 420,
      }),
    );
    expect(
      hookMocks.setters.some((setter) =>
        setter.mock.calls.some((call) => call[0] === "switching-partial"),
      ),
    ).toBe(true);
    expect(
      hookMocks.setters.some((setter) =>
        setter.mock.calls.some((call) => call[0] === "short"),
      ),
    ).toBe(true);
    expect(hookMocks.refs[0].current).toBeNull();
    expect(hookMocks.refs[3].current).toBeNull();
  });

  it("pauses and preserves progress when a mode switch save fails", async () => {
    persistenceMocks.getRecoveredPomodoroSession.mockResolvedValue(null);
    persistenceMocks.finishPomodoroSession.mockRejectedValue(new Error("save failed"));

    const { TimerCard } = await import("@/features/timer/TimerCard/TimeCard");
    const tree = TimerCard({
      groupId: "group-7",
      persistenceMode: "anonymous",
      completedTodayCount: 0,
      dailyGoalProgress: 0,
      dailyTarget: 8,
    });

    hookMocks.refs[0].current = {
      id: "session-switch",
      groupId: "group-7",
      mode: "anonymous",
      type: "POMODORO",
      startedAt: "2026-05-19T11:53:00.000Z",
      plannedMinutes: 25,
      state: "paused",
      accumulatedElapsedSeconds: 420,
      token: 0,
    };

    const shortModeButton = tree.props.children[0].props.children[1];
    shortModeButton.props.onClick();
    await flushMicrotasks();

    expect(persistenceMocks.finishPomodoroSession).toHaveBeenCalledWith(
      "session-switch",
      "anonymous",
      420,
    );
    expect(hookMocks.refs[0].current).toEqual(
      expect.objectContaining({
        id: "session-switch",
        state: "paused",
        accumulatedElapsedSeconds: 420,
      }),
    );
    expect(hookMocks.setters[2]).toHaveBeenCalledWith(1080);
    expect(hookMocks.setters[6]).toHaveBeenCalledWith({
      status: "paused",
      elapsedSeconds: 420,
      remainingSeconds: 1080,
    });
    expect(globalThis.alert).toHaveBeenCalledWith("pomodoro.timer.alert.switchError");
    expect(hookMocks.refs[3].current).toBeNull();
  });

});
