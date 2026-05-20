import { describe, expect, it } from "vitest";
import {
  getBreakRecommendation,
  LONG_BREAK_INTERVAL,
  resolvePersistenceOutcome,
} from "@/domain/pomodoro/timer/timerMachine";

describe("resolvePersistenceOutcome", () => {
  it("preserves an explicit completed outcome", () => {
    expect(
      resolvePersistenceOutcome(
        "completed",
        "2026-05-19T10:00:00.000Z",
        25,
        Date.parse("2026-05-19T10:10:00.000Z"),
      ),
    ).toBe("completed");
  });

  it("promotes a partial request to completed when the planned duration already elapsed", () => {
    expect(
      resolvePersistenceOutcome(
        "partial",
        "2026-05-19T10:00:00.000Z",
        25,
        Date.parse("2026-05-19T10:25:00.000Z"),
      ),
    ).toBe("completed");
  });

  it("keeps partial when the session stops before the boundary", () => {
    expect(
      resolvePersistenceOutcome(
        "partial",
        "2026-05-19T10:00:00.000Z",
        25,
        Date.parse("2026-05-19T10:24:59.000Z"),
      ),
    ).toBe("partial");
  });

  it("keeps the requested outcome when the session start timestamp is invalid", () => {
    expect(
      resolvePersistenceOutcome(
        "partial",
        "not-a-date",
        25,
        Date.parse("2026-05-19T10:25:00.000Z"),
      ),
    ).toBe("partial");
  });

  it("treats negative planned minutes as zero when resolving persistence", () => {
    expect(
      resolvePersistenceOutcome(
        "partial",
        "2026-05-19T10:00:00.000Z",
        -5,
        Date.parse("2026-05-19T10:00:00.000Z"),
      ),
    ).toBe("completed");
  });
});

describe("getBreakRecommendation", () => {
  it("recommends a short break before reaching the long-break cadence", () => {
    expect(getBreakRecommendation(1)).toEqual({
      completedPomodoros: 1,
      interval: LONG_BREAK_INTERVAL,
      mode: "short",
    });
  });

  it("recommends a long break when the completed count reaches the default cadence", () => {
    expect(getBreakRecommendation(LONG_BREAK_INTERVAL)).toEqual({
      completedPomodoros: LONG_BREAK_INTERVAL,
      interval: LONG_BREAK_INTERVAL,
      mode: "long",
    });
  });

  it("supports a custom long-break cadence", () => {
    expect(getBreakRecommendation(3, 3)).toEqual({
      completedPomodoros: 3,
      interval: 3,
      mode: "long",
    });
  });
});
