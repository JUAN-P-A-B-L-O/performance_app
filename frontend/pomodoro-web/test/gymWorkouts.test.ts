import { describe, expect, it, vi } from "vitest";
import {
  createWorkoutSet,
  normalizeWorkoutSession,
  validateWorkoutSession,
} from "@/modules/gym/domain/workouts";

describe("gym workout domain helpers", () => {
  it("normalizes workout sessions into a safe editable shape", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-19T12:00:00.000Z"));

    const workout = normalizeWorkoutSession({
      id: " workout-1 ",
      startedAt: "invalid-date",
      endedAt: "also-invalid",
      durationMin: 44.6,
      notes: "  Felt strong  ",
      programDayId: " upper-a ",
      exercises: [
        {
          exerciseId: " bench-press ",
          target: " 3 x 5 ",
          sets: [
            {
              setNumber: 7,
              weight: 100.25,
              reps: 5.6,
              rpe: Number.POSITIVE_INFINITY,
              restSec: 90.4,
              note: " top set ",
            },
          ],
        },
        {
          exerciseId: "pull-up",
          target: "AMRAP",
          sets: [],
        },
      ],
    });

    expect(workout).toEqual({
      id: "workout-1",
      startedAt: "2026-05-19T12:00:00.000Z",
      endedAt: undefined,
      durationMin: 45,
      notes: "Felt strong",
      programDayId: "upper-a",
      exercises: [
        {
          exerciseId: "bench-press",
          target: "3 x 5",
          hitTarget: true,
          sets: [
            {
              setNumber: 1,
              weight: 100.25,
              reps: 6,
              rpe: 0,
              restSec: 90,
              note: "top set",
            },
          ],
        },
        {
          exerciseId: "pull-up",
          target: "AMRAP",
          hitTarget: false,
          sets: [createWorkoutSet(1)],
        },
      ],
    });

    vi.useRealTimers();
  });

  it("reports the new workout validation failures for invalid timing and sets", () => {
    const errors = validateWorkoutSession({
      id: "workout-1",
      startedAt: "2026-05-19T12:00:00.000Z",
      endedAt: "2026-05-19T11:00:00.000Z",
      durationMin: 0,
      exercises: [
        {
          exerciseId: "",
          target: "3 x 5",
          hitTarget: false,
          sets: [
            {
              setNumber: 1,
              weight: -1,
              reps: -2,
              rpe: 11,
              restSec: -30,
            },
          ],
        },
      ],
    });

    expect(errors).toEqual([
      "Workout end time cannot be before start time.",
      "Workout duration must be at least 1 minute.",
      "Exercise 1 is missing an id.",
      "Exercise 1, set 1: Weight must be 0 or greater.",
      "Exercise 1, set 1: Reps must be 0 or greater.",
      "Exercise 1, set 1: RPE must be between 0 and 10.",
      "Exercise 1, set 1: Rest must be 0 or greater.",
    ]);
  });
});
