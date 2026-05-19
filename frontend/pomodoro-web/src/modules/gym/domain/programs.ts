import { ProgramDay, ProgramExercise, ProgramTemplate, ProgramWeek } from "./types";

function createId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEmptyProgram(name = ""): ProgramTemplate {
  return {
    id: createId("program"),
    name,
    status: "active",
    weeks: [createEmptyWeek(1)],
  };
}

export function createEmptyWeek(weekNumber: number): ProgramWeek {
  return {
    weekNumber,
    days: [createEmptyDay(weekNumber, 1)],
  };
}

export function createEmptyDay(weekNumber: number, dayNumber: number): ProgramDay {
  return {
    id: createId("day"),
    name: `Day ${weekNumber}.${dayNumber}`,
    exercises: [createEmptyExercise()],
  };
}

export function createEmptyExercise(): ProgramExercise {
  return {
    exerciseId: "",
    sets: 3,
    reps: "8-10",
    rest: "90 sec",
    rpe: "",
    tempo: "",
    warmup: "",
  };
}

function normalizeExercise(exercise: Partial<ProgramExercise> | undefined): ProgramExercise {
  return {
    exerciseId: typeof exercise?.exerciseId === "string" ? exercise.exerciseId : "",
    sets:
      typeof exercise?.sets === "number" && Number.isFinite(exercise.sets)
        ? Math.max(1, Math.round(exercise.sets))
        : 1,
    reps: typeof exercise?.reps === "string" ? exercise.reps : "",
    rest: typeof exercise?.rest === "string" ? exercise.rest : "",
    rpe: typeof exercise?.rpe === "string" ? exercise.rpe : "",
    tempo: typeof exercise?.tempo === "string" ? exercise.tempo : "",
    warmup: typeof exercise?.warmup === "string" ? exercise.warmup : "",
  };
}

function normalizeDay(
  day: Partial<ProgramDay> | undefined,
  weekNumber: number,
  dayNumber: number
): ProgramDay {
  const exercises = Array.isArray(day?.exercises)
    ? day.exercises.map((exercise) => normalizeExercise(exercise))
    : [];

  return {
    id:
      typeof day?.id === "string" && day.id.trim().length > 0
        ? day.id
        : createId("day"),
    name:
      typeof day?.name === "string" && day.name.trim().length > 0
        ? day.name
        : `Day ${weekNumber}.${dayNumber}`,
    exercises: exercises.length > 0 ? exercises : [createEmptyExercise()],
  };
}

function normalizeWeek(
  week: Partial<ProgramWeek> | undefined,
  weekIndex: number
): ProgramWeek {
  const weekNumber = weekIndex + 1;
  const days = Array.isArray(week?.days)
    ? week.days.map((day, dayIndex) => normalizeDay(day, weekNumber, dayIndex + 1))
    : [];

  return {
    weekNumber,
    days: days.length > 0 ? days : [createEmptyDay(weekNumber, 1)],
  };
}

export function normalizeProgram(program: Partial<ProgramTemplate> | undefined): ProgramTemplate {
  const weeks = Array.isArray(program?.weeks)
    ? program.weeks.map((week, index) => normalizeWeek(week, index))
    : [];

  return {
    id:
      typeof program?.id === "string" && program.id.trim().length > 0
        ? program.id
        : createId("program"),
    name: typeof program?.name === "string" ? program.name : "",
    status: program?.status === "archived" ? "archived" : "active",
    weeks: weeks.length > 0 ? weeks : [createEmptyWeek(1)],
  };
}

export function duplicateProgram(program: ProgramTemplate): ProgramTemplate {
  const normalized = normalizeProgram(program);
  return {
    ...normalized,
    id: createId("program"),
    name: normalized.name ? `${normalized.name} (Copy)` : "Copy",
    weeks: normalized.weeks.map((week, weekIndex) => ({
      weekNumber: weekIndex + 1,
      days: week.days.map((day) => ({
        ...day,
        id: createId("day"),
        exercises: day.exercises.map((exercise) => ({ ...exercise })),
      })),
    })),
  };
}

export function isProgramExercisePlayable(exercise: ProgramExercise) {
  return (
    exercise.exerciseId.trim().length > 0 &&
    exercise.reps.trim().length > 0 &&
    exercise.rest.trim().length > 0 &&
    exercise.sets > 0
  );
}

export function isProgramDayPlayable(day: ProgramDay) {
  return day.exercises.some((exercise) => isProgramExercisePlayable(exercise));
}

export function countProgramExercises(program: ProgramTemplate) {
  return program.weeks.reduce(
    (total, week) =>
      total + week.days.reduce((dayTotal, day) => dayTotal + day.exercises.length, 0),
    0
  );
}
