import { describe, expect, it } from "vitest";
import {
  canNavigateBack,
  createNavigationState,
  resolveNavigationState,
} from "@/components/navigation/navigationHistory";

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
});
