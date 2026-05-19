import { describe, expect, it } from "vitest";
import {
  isExerciseReferenced,
  normalizeExercise,
  validateCustomExercise,
} from "@/modules/gym/domain/exercises";
import type { Exercise, ProgramTemplate, WorkoutSession } from "@/modules/gym/domain/types";

describe("gym exercise domain helpers", () => {
  it("normalizes custom exercise fields before persistence", () => {
    const normalized = normalizeExercise({
      id: " custom-ex-1 ",
      name: " Safety Bar Box Squat ",
      primaryMuscles: [" Quads ", "Quads", ""],
      secondaryMuscles: [" Glutes ", "Glutes"],
      equipment: " safety squat bar ",
      category: " compound ",
      difficulty: " intermediate ",
      cues: [" Brace hard ", "", "Brace hard"],
      mediaUrl: " https://example.com/demo ",
      variations: [" Pin Squat ", "Pin Squat", ""],
      isCustom: true,
      createdAt: " 2026-05-19T00:00:00.000Z ",
    });

    expect(normalized).toEqual({
      id: "custom-ex-1",
      name: "Safety Bar Box Squat",
      primaryMuscles: ["Quads"],
      secondaryMuscles: ["Glutes"],
      equipment: "safety squat bar",
      category: "compound",
      difficulty: "intermediate",
      cues: ["Brace hard"],
      mediaUrl: "https://example.com/demo",
      variations: ["Pin Squat"],
      isCustom: true,
      createdAt: "2026-05-19T00:00:00.000Z",
    });
  });

  it("validates the required custom exercise fields and media URL", () => {
    const exercise: Exercise = {
      id: "",
      name: "",
      primaryMuscles: [],
      secondaryMuscles: [],
      equipment: "",
      category: "",
      difficulty: "",
      cues: [],
      mediaUrl: "not-a-url",
      variations: [],
      isCustom: true,
      createdAt: "2026-05-19T00:00:00.000Z",
    };

    expect(validateCustomExercise(exercise)).toEqual([
      "Exercise id is required.",
      "Exercise name is required.",
      "Equipment is required.",
      "Category is required.",
      "Difficulty is required.",
      "At least one primary muscle is required.",
      "Media URL must be a valid absolute URL.",
    ]);
  });

  it("detects when a custom exercise is still referenced by programs or workouts", () => {
    const programs: ProgramTemplate[] = [
      {
        id: "program-1",
        name: "Upper Lower",
        weeks: [
          {
            weekNumber: 1,
            days: [
              {
                id: "day-1",
                name: "Lower A",
                exercises: [{ exerciseId: "custom-ex-1", sets: 4, reps: "6", rest: "120 sec" }],
              },
            ],
          },
        ],
      },
    ];
    const workouts: WorkoutSession[] = [
      {
        id: "workout-1",
        startedAt: "2026-05-19T00:00:00.000Z",
        exercises: [
          {
            exerciseId: "custom-ex-2",
            target: "3 x 10",
            hitTarget: true,
            sets: [{ setNumber: 1, weight: 100, reps: 10 }],
          },
        ],
      },
    ];

    expect(isExerciseReferenced("custom-ex-1", programs, workouts)).toBe(true);
    expect(isExerciseReferenced("custom-ex-2", programs, workouts)).toBe(true);
    expect(isExerciseReferenced("custom-ex-3", programs, workouts)).toBe(false);
  });
});
