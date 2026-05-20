import { describe, expect, it } from "vitest";
import {
  countsTowardDailyGoal,
  getDailyGoalProgressContribution,
  getMinimumFocusProgressThresholdSeconds,
  getSessionStatusFromElapsed,
  resolveSessionTransition,
  resolveTerminalOutcome,
} from "@/domain/pomodoro/timer/sessionOutcomeRules";

describe("resolveSessionTransition", () => {
  it("keeps pause as a non-persisted state transition", () => {
    expect(
      resolveSessionTransition({
        action: "pause",
        elapsedSeconds: 300,
        plannedDurationSeconds: 1500,
        type: "POMODORO",
      }),
    ).toEqual({
      action: "pause",
      nextState: "paused",
      shouldPersist: false,
      countsTowardGoal: false,
    });
  });

  it("finalizes a mode switch as partial when the active session is still short", () => {
    expect(
      resolveSessionTransition({
        action: "mode-switch",
        elapsedSeconds: 420,
        plannedDurationSeconds: 1500,
        requestedOutcome: "partial",
        type: "POMODORO",
      }),
    ).toEqual({
      action: "mode-switch",
      nextState: "partial",
      shouldPersist: true,
      persistedElapsedSeconds: 420,
      countsTowardGoal: false,
    });
  });

  it("promotes a mode switch to completed once the session has already crossed the boundary", () => {
    expect(
      resolveSessionTransition({
        action: "mode-switch",
        elapsedSeconds: 1505,
        plannedDurationSeconds: 1500,
        requestedOutcome: "partial",
        type: "POMODORO",
      }),
    ).toEqual({
      action: "mode-switch",
      nextState: "completed",
      shouldPersist: true,
      persistedElapsedSeconds: 1500,
      countsTowardGoal: true,
    });
  });

  it("keeps finish idempotent by clamping repeated completion writes to the planned duration", () => {
    expect(
      resolveSessionTransition({
        action: "finish",
        elapsedSeconds: 1512,
        plannedDurationSeconds: 1500,
        requestedOutcome: "completed",
        type: "POMODORO",
      }),
    ).toEqual({
      action: "finish",
      nextState: "completed",
      shouldPersist: true,
      persistedElapsedSeconds: 1500,
      countsTowardGoal: true,
    });
  });
});

describe("session outcome helpers", () => {
  it("derives terminal outcomes from the elapsed boundary", () => {
    expect(resolveTerminalOutcome("partial", 1499, 1500)).toBe("partial");
    expect(resolveTerminalOutcome("partial", 1500, 1500)).toBe("completed");
  });

  it("maps elapsed time to persisted status consistently", () => {
    expect(getSessionStatusFromElapsed("POMODORO", 1499)).toBe("PARTIAL");
    expect(getSessionStatusFromElapsed("POMODORO", 1500)).toBe("COMPLETED");
  });

  it("counts only completed focus sessions toward the daily goal", () => {
    expect(countsTowardDailyGoal("POMODORO", "COMPLETED")).toBe(true);
    expect(countsTowardDailyGoal("POMODORO", "PARTIAL")).toBe(false);
    expect(countsTowardDailyGoal("SHORT_BREAK", "COMPLETED")).toBe(false);
  });

  it("credits partial focus progress only after the minimum threshold", () => {
    expect(
      getDailyGoalProgressContribution(
        "POMODORO",
        "PARTIAL",
        getMinimumFocusProgressThresholdSeconds() - 1,
      ),
    ).toBe(0);

    expect(
      getDailyGoalProgressContribution(
        "POMODORO",
        "PARTIAL",
        getMinimumFocusProgressThresholdSeconds(),
      ),
    ).toBe(0.2);
  });

  it("keeps completed focus sessions at one full progress unit", () => {
    expect(
      getDailyGoalProgressContribution("POMODORO", "COMPLETED", 1500),
    ).toBe(1);
    expect(
      getDailyGoalProgressContribution("SHORT_BREAK", "COMPLETED", 300),
    ).toBe(0);
  });
});
