import { Exercise, ProgramTemplate, WorkoutSession } from "./types";

function normalizeText(value: string) {
  return value.trim();
}

function normalizeList(values: string[]) {
  return Array.from(
    new Set(values.map((value) => normalizeText(value)).filter(Boolean))
  );
}

export function createExerciseId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `custom-ex-${crypto.randomUUID()}`;
  }

  return `custom-ex-${Date.now()}`;
}

export function normalizeExercise(exercise: Exercise): Exercise {
  return {
    ...exercise,
    id: normalizeText(exercise.id),
    name: normalizeText(exercise.name),
    primaryMuscles: normalizeList(exercise.primaryMuscles),
    secondaryMuscles: normalizeList(exercise.secondaryMuscles),
    equipment: normalizeText(exercise.equipment),
    category: normalizeText(exercise.category),
    difficulty: normalizeText(exercise.difficulty),
    cues: normalizeList(exercise.cues),
    mediaUrl: normalizeText(exercise.mediaUrl ?? "") || undefined,
    variations: normalizeList(exercise.variations),
    createdAt: normalizeText(exercise.createdAt),
  };
}

export function validateCustomExercise(exercise: Exercise) {
  const errors: string[] = [];

  if (!exercise.id) {
    errors.push("Exercise id is required.");
  }

  if (!exercise.name) {
    errors.push("Exercise name is required.");
  }

  if (!exercise.equipment) {
    errors.push("Equipment is required.");
  }

  if (!exercise.category) {
    errors.push("Category is required.");
  }

  if (!exercise.difficulty) {
    errors.push("Difficulty is required.");
  }

  if (exercise.primaryMuscles.length === 0) {
    errors.push("At least one primary muscle is required.");
  }

  if (exercise.mediaUrl) {
    try {
      new URL(exercise.mediaUrl);
    } catch {
      errors.push("Media URL must be a valid absolute URL.");
    }
  }

  return errors;
}

export function isExerciseReferenced(
  exerciseId: string,
  programs: ProgramTemplate[],
  workouts: WorkoutSession[]
) {
  return (
    programs.some((program) =>
      program.weeks.some((week) =>
        week.days.some((day) =>
          day.exercises.some((exercise) => exercise.exerciseId === exerciseId)
        )
      )
    ) ||
    workouts.some((workout) =>
      workout.exercises.some((exercise) => exercise.exerciseId === exerciseId)
    )
  );
}
