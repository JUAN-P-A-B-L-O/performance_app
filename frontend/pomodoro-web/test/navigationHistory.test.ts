import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canNavigateBack,
  createNavigationState,
  readNavigationState,
  resolveNavigationState,
  writeNavigationState,
} from "@/components/navigation/navigationHistory";

const originalWindow = globalThis.window;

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

describe("navigationHistory", () => {
  it("allows back navigation after an in-app push", () => {
    const initialState = createNavigationState("home");
    const nextState = resolveNavigationState("analytics", "PUSH", initialState);

    expect(nextState).toEqual({
      entries: ["home", "analytics"],
      index: 1,
    });
    expect(canNavigateBack(nextState)).toBe(true);
  });

  it("falls back instead of leaving the app on a direct nested entry", () => {
    const nextState = resolveNavigationState("analytics", "POP", null);

    expect(nextState).toEqual({
      entries: ["analytics"],
      index: 0,
    });
    expect(canNavigateBack(nextState)).toBe(false);
  });

  it("resets to the current page after a reload when the new entry key is unknown", () => {
    const storedState = {
      entries: ["pomodoro-home", "analytics-before-reload"],
      index: 1,
    };

    const nextState = resolveNavigationState("analytics-after-reload", "POP", storedState);

    expect(nextState).toEqual({
      entries: ["analytics-after-reload"],
      index: 0,
    });
    expect(canNavigateBack(nextState)).toBe(false);
  });

  it("keeps in-app back navigation working for known pop entries", () => {
    const storedState = {
      entries: ["gym-home", "workouts", "workout-detail"],
      index: 2,
    };

    const nextState = resolveNavigationState("workouts", "POP", storedState);

    expect(nextState).toEqual({
      entries: ["gym-home", "workouts", "workout-detail"],
      index: 1,
    });
    expect(canNavigateBack(nextState)).toBe(true);
  });

  it("replaces the current history entry without losing previous back targets", () => {
    const storedState = {
      entries: ["gym-home", "workouts", "draft-workout"],
      index: 2,
    };

    const nextState = resolveNavigationState("saved-workout", "REPLACE", storedState);

    expect(nextState).toEqual({
      entries: ["gym-home", "workouts", "saved-workout"],
      index: 2,
    });
    expect(canNavigateBack(nextState)).toBe(true);
  });

  it("reads back a stored navigation state for future back-button decisions", () => {
    const sessionStorage = {
      getItem: vi.fn(() =>
        JSON.stringify({
          entries: ["pomodoro-home", "analytics"],
          index: 1,
        }),
      ),
      setItem: vi.fn(),
    };

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { sessionStorage },
      writable: true,
    });

    expect(readNavigationState()).toEqual({
      entries: ["pomodoro-home", "analytics"],
      index: 1,
    });
  });

  it("ignores invalid stored navigation state payloads", () => {
    const sessionStorage = {
      getItem: vi.fn(() => '{"entries":["pomodoro-home"],"index":"1"}'),
      setItem: vi.fn(),
    };

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { sessionStorage },
      writable: true,
    });

    expect(readNavigationState()).toBeNull();
  });

  it("writes the navigation state into session storage", () => {
    const sessionStorage = {
      getItem: vi.fn(),
      setItem: vi.fn(),
    };

    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { sessionStorage },
      writable: true,
    });

    const navigationState = {
      entries: ["pomodoro-home", "analytics"],
      index: 1,
    };

    writeNavigationState(navigationState);

    expect(sessionStorage.setItem).toHaveBeenCalledWith(
      "app.navigation.history",
      JSON.stringify(navigationState),
    );
  });
});
