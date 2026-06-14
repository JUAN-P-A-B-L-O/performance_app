import {
  BodyWeightEntry,
  Exercise,
  Goal,
  MealTemplate,
  MeasurementEntry,
  NutritionDaySummary,
  ProgramTemplate,
  RecoveryEntry,
  UserProfile,
  WorkoutSession,
} from "../domain/types";
import {
  isExerciseReferenced,
  normalizeExercise,
  validateCustomExercise,
} from "../domain/exercises";
import { normalizeWorkoutSession, validateWorkoutSession } from "../domain/workouts";
import { duplicateProgram, normalizeProgram } from "../domain/programs";
import { seedGymDataIfEmpty } from "../mocks/seed";
import { ensureSeeded, read, write } from "./storage";

const USER_KEY = "gym:user";
const EXERCISE_KEY = "gym:exercises";
const PROGRAM_KEY = "gym:programs";
const WORKOUT_KEY = "gym:workouts";
const BODY_KEY = "gym:bodyweights";
const MEASUREMENT_KEY = "gym:measurements";
const NUTRITION_KEY = "gym:nutrition";
const MEAL_KEY = "gym:mealTemplates";
const RECOVERY_KEY = "gym:recovery";
const GOAL_KEY = "gym:goals";

function readList<T>(key: string) {
  ensureStorageReady();
  const list = read<T[]>(key, []);
  return Array.isArray(list) ? list : [];
}

function updateList<T extends { id: string }>(key: string, item: T) {
  const list = readList<T>(key);
  const index = list.findIndex((entry) => entry.id === item.id);
  if (index >= 0) {
    list[index] = item;
  } else {
    list.push(item);
  }
  write(key, list);
}

function deleteFromList<T extends { id: string }>(key: string, id: string) {
  const list = readList<T>(key);
  write(
    key,
    list.filter((entry) => entry.id !== id)
  );
}

function ensureStorageReady() {
  ensureSeeded(seedGymDataIfEmpty);
}

export const GymRepositoryMock = {
  async getUser() {
    ensureStorageReady();
    return read<UserProfile>(USER_KEY, {
      id: "",
      name: "",
      nickname: "",
      height: { value: 0, unit: "cm" },
      goal: "maintenance",
      experience: "beginner",
      units: { weight: "kg", height: "cm", energy: "calories" },
      activityLevel: "",
    });
  },
  async saveUser(user: UserProfile) {
    ensureStorageReady();
    write(USER_KEY, user);
  },
  async listExercises() {
    return readList<Exercise>(EXERCISE_KEY);
  },
  async getExercise(id: string) {
    return readList<Exercise>(EXERCISE_KEY).find(
      (exercise) => exercise.id === id
    );
  },
  async saveExercise(exercise: Exercise) {
    const normalizedExercise = normalizeExercise(exercise);
    const existingExercise = readList<Exercise>(EXERCISE_KEY).find(
      (item) => item.id === normalizedExercise.id
    );

    if (existingExercise && !existingExercise.isCustom) {
      throw new Error("Built-in exercises cannot be edited.");
    }

    if (normalizedExercise.isCustom) {
      const validationErrors = validateCustomExercise(normalizedExercise);
      if (validationErrors.length > 0) {
        throw new Error(validationErrors[0]);
      }
    }

    updateList(EXERCISE_KEY, {
      ...normalizedExercise,
      createdAt:
        normalizedExercise.createdAt || existingExercise?.createdAt || new Date().toISOString(),
    });
  },
  async deleteExercise(id: string) {
    const exercise = readList<Exercise>(EXERCISE_KEY).find((item) => item.id === id);

    if (!exercise) {
      return;
    }

    if (!exercise.isCustom) {
      throw new Error("Built-in exercises cannot be deleted.");
    }

    const programs = readList<ProgramTemplate>(PROGRAM_KEY).map((program) =>
      normalizeProgram(program)
    );
    const workouts = readList<WorkoutSession>(WORKOUT_KEY);

    if (isExerciseReferenced(id, programs, workouts)) {
      throw new Error(
        "This exercise is still used in a program or workout and cannot be deleted."
      );
    }

    deleteFromList<Exercise>(EXERCISE_KEY, id);
  },
  async listPrograms() {
    return readList<ProgramTemplate>(PROGRAM_KEY).map((program) =>
      normalizeProgram(program)
    );
  },
  async getProgram(id: string) {
    const program = readList<ProgramTemplate>(PROGRAM_KEY).find(
      (program) => program.id === id
    );
    return program ? normalizeProgram(program) : undefined;
  },
  async saveProgram(program: ProgramTemplate) {
    updateList(PROGRAM_KEY, normalizeProgram(program));
  },
  async duplicateProgram(id: string) {
    const programs = readList<ProgramTemplate>(PROGRAM_KEY);
    const program = programs.find((item) => item.id === id);
    if (!program) {
      return;
    }
    const clone = duplicateProgram(program);
    write(PROGRAM_KEY, [...programs, clone]);
  },
  async deleteProgram(id: string) {
    deleteFromList<ProgramTemplate>(PROGRAM_KEY, id);
  },
  async listWorkouts() {
    return readList<WorkoutSession>(WORKOUT_KEY).map((workout) =>
      normalizeWorkoutSession(workout)
    );
  },
  async getWorkout(id: string) {
    const workout = readList<WorkoutSession>(WORKOUT_KEY).find(
      (entry) => entry.id === id
    );
    return workout ? normalizeWorkoutSession(workout) : undefined;
  },
  async saveWorkout(workout: WorkoutSession) {
    const normalizedWorkout = normalizeWorkoutSession(workout);
    const validationErrors = validateWorkoutSession(normalizedWorkout);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors[0]);
    }

    updateList(WORKOUT_KEY, normalizedWorkout);
  },
  async deleteWorkout(id: string) {
    deleteFromList<WorkoutSession>(WORKOUT_KEY, id);
  },
  async listBodyWeight() {
    return readList<BodyWeightEntry>(BODY_KEY);
  },
  async addBodyWeight(entry: BodyWeightEntry) {
    updateList(BODY_KEY, entry);
  },
  async deleteBodyWeight(id: string) {
    deleteFromList<BodyWeightEntry>(BODY_KEY, id);
  },
  async listMeasurements() {
    return readList<MeasurementEntry>(MEASUREMENT_KEY);
  },
  async saveMeasurement(entry: MeasurementEntry) {
    updateList(MEASUREMENT_KEY, {
      ...entry,
      photos: entry.photos ?? [],
    });
  },
  async deleteMeasurement(id: string) {
    deleteFromList<MeasurementEntry>(MEASUREMENT_KEY, id);
  },
  async getNutritionDay(date: string) {
    return readList<NutritionDaySummary>(NUTRITION_KEY).find(
      (day) => day.date === date
    );
  },
  async upsertNutritionDay(day: NutritionDaySummary) {
    updateList(NUTRITION_KEY, day);
  },
  async listNutritionRange(from: string, to: string) {
    return readList<NutritionDaySummary>(NUTRITION_KEY).filter(
      (day) => day.date >= from && day.date <= to
    );
  },
  async listMealTemplates() {
    return readList<MealTemplate>(MEAL_KEY);
  },
  async saveMealTemplates(templates: MealTemplate[]) {
    write(MEAL_KEY, templates);
  },
  async getRecoveryDay(date: string) {
    return readList<RecoveryEntry>(RECOVERY_KEY).find(
      (day) => day.date === date
    );
  },
  async upsertRecoveryDay(day: RecoveryEntry) {
    updateList(RECOVERY_KEY, day);
  },
  async listRecoveryRange(from: string, to: string) {
    return readList<RecoveryEntry>(RECOVERY_KEY).filter(
      (day) => day.date >= from && day.date <= to
    );
  },
  async listGoals() {
    return readList<Goal>(GOAL_KEY);
  },
  async saveGoal(goal: Goal) {
    updateList(GOAL_KEY, goal);
  },
};
