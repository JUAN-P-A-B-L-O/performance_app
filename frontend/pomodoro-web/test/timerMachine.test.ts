import { describe, expect, it } from "vitest";
import { resolvePersistenceOutcome } from "@/domain/pomodoro/timer/timerMachine";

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
