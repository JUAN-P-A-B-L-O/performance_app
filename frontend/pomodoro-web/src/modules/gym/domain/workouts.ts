import { SetEntry, WorkoutExercise, WorkoutSession } from "./types";
import { validateReps, validateRpe, validateWeight } from "./validators";

function normalizeText(value: string | undefined) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeDate(value: string | undefined) {
  if (!value) {
    return undefined;
  }

  return Number.isNaN(Date.parse(value)) ? undefined : value;
}

function normalizeNumber(value: number | undefined, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function createWorkoutSet(setNumber: number): SetEntry {
  return {
    setNumber,
    weight: 0,
    reps: 0,
    rpe: 0,
  };
}

function normalizeSet(set: Partial<SetEntry> | undefined, index: number): SetEntry {
  const note = normalizeText(set?.note);
  const restSec = normalizeNumber(set?.restSec);

  return {
    setNumber: index + 1,
    weight: normalizeNumber(set?.weight),
    reps: Math.max(0, Math.round(normalizeNumber(set?.reps))),
    rpe:
      set?.rpe == null
        ? undefined
        : Number.isFinite(set.rpe)
          ? Number(set.rpe)
          : 0,
    restSec: restSec > 0 ? Math.round(restSec) : undefined,
    note: note || undefined,
  };
}

function normalizeWorkoutExercise(
  exercise: Partial<WorkoutExercise> | undefined
): WorkoutExercise {
  const sets = Array.isArray(exercise?.sets)
    ? exercise.sets.map((entry, index) => normalizeSet(entry, index))
    : [];
  const normalizedSets = sets.length > 0 ? sets : [createWorkoutSet(1)];

  return {
    exerciseId: normalizeText(exercise?.exerciseId),
    target: normalizeText(exercise?.target),
    hitTarget: normalizedSets.every((set) => set.reps > 0),
    topSet: normalizeText(exercise?.topSet) || undefined,
    backoff: normalizeText(exercise?.backoff) || undefined,
    sets: normalizedSets,
  };
}

export function normalizeWorkoutSession(
  workout: Partial<WorkoutSession> | undefined
): WorkoutSession {
  const exercises = Array.isArray(workout?.exercises)
    ? workout.exercises.map((exercise) => normalizeWorkoutExercise(exercise))
    : [];
  const notes = normalizeText(workout?.notes);
  const startedAt = normalizeDate(workout?.startedAt) ?? new Date().toISOString();
  const endedAt = normalizeDate(workout?.endedAt);
  const duration =
    workout?.durationMin == null
      ? undefined
      : Math.max(1, Math.round(normalizeNumber(workout.durationMin, 1)));

  return {
    id: normalizeText(workout?.id),
    startedAt,
    endedAt,
    durationMin: duration,
    notes: notes || undefined,
    programDayId: normalizeText(workout?.programDayId) || undefined,
    exercises,
  };
}

export function validateWorkoutSession(workout: WorkoutSession) {
  const errors: string[] = [];

  if (!workout.id) {
    errors.push("Workout id is required.");
  }

  if (Number.isNaN(Date.parse(workout.startedAt))) {
    errors.push("Workout start time is invalid.");
  }

  if (workout.endedAt && Number.isNaN(Date.parse(workout.endedAt))) {
    errors.push("Workout end time is invalid.");
  }

  if (
    workout.endedAt &&
    !Number.isNaN(Date.parse(workout.startedAt)) &&
    Date.parse(workout.endedAt) < Date.parse(workout.startedAt)
  ) {
    errors.push("Workout end time cannot be before start time.");
  }

  if (workout.durationMin != null && (!Number.isInteger(workout.durationMin) || workout.durationMin < 1)) {
    errors.push("Workout duration must be at least 1 minute.");
  }

  if (workout.exercises.length === 0) {
    errors.push("Workout must include at least one exercise.");
  }

  workout.exercises.forEach((exercise, exerciseIndex) => {
    if (!exercise.exerciseId) {
      errors.push(`Exercise ${exerciseIndex + 1} is missing an id.`);
    }

    if (exercise.sets.length === 0) {
      errors.push(`Exercise ${exerciseIndex + 1} must include at least one set.`);
      return;
    }

    exercise.sets.forEach((set, setIndex) => {
      const weightError = validateWeight(set.weight);
      const repsError = validateReps(set.reps);
      const rpeError = validateRpe(set.rpe);

      if (weightError) {
        errors.push(`Exercise ${exerciseIndex + 1}, set ${setIndex + 1}: ${weightError}`);
      }

      if (repsError) {
        errors.push(`Exercise ${exerciseIndex + 1}, set ${setIndex + 1}: ${repsError}`);
      }

      if (rpeError) {
        errors.push(`Exercise ${exerciseIndex + 1}, set ${setIndex + 1}: ${rpeError}`);
      }

      if (set.restSec != null && (!Number.isInteger(set.restSec) || set.restSec < 0)) {
        errors.push(
          `Exercise ${exerciseIndex + 1}, set ${setIndex + 1}: Rest must be 0 or greater.`
        );
      }
    });
  });

  return errors;
}
