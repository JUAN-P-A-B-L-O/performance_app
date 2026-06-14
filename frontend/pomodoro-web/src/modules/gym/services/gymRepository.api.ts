import axios from "axios";
import { http } from "@/api/httpClient";
import type {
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
import type { GymRepository } from "./gymRepository";
import { normalizeWorkoutSession, validateWorkoutSession } from "../domain/workouts";
import { GymRepositoryMock } from "./gymRepository.mock";

class GymApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GymApiError";
  }
}

async function request<T>(
  work: () => Promise<T>,
  fallbackMessage: string,
  fallback?: () => Promise<T>
): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (
      fallback &&
      (!axios.isAxiosError(error) ||
        !error.response ||
        [404, 405, 501, 502, 503, 504].includes(error.response.status))
    ) {
      return fallback();
    }

    if (axios.isAxiosError(error)) {
      const message =
        typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : fallbackMessage;
      throw new GymApiError(message);
    }

    throw new GymApiError(fallbackMessage);
  }
}

export const GymRepositoryApi: GymRepository = {
  getUser() {
    return request(
      async () => (await http.get<UserProfile>("/gym/user")).data,
      "Unable to load gym profile.",
      () => GymRepositoryMock.getUser()
    );
  },
  saveUser(user) {
    return request(
      async () => {
        await http.put("/gym/user", user);
      },
      "Unable to save gym profile.",
      () => GymRepositoryMock.saveUser(user)
    );
  },
  listExercises() {
    return request(
      async () => (await http.get<Exercise[]>("/gym/exercises")).data,
      "Unable to load exercises.",
      () => GymRepositoryMock.listExercises()
    );
  },
  getExercise(id) {
    return request(async () => {
      const response = await http.get<Exercise>(`/gym/exercises/${id}`, {
        validateStatus: (status) => status === 200 || status === 404,
      });
      return response.status === 404 ? undefined : response.data;
    }, "Unable to load exercise.", () => GymRepositoryMock.getExercise(id));
  },
  saveExercise(exercise) {
    return request(async () => {
      await http.put(`/gym/exercises/${exercise.id}`, exercise);
    }, "Unable to save exercise.", () => GymRepositoryMock.saveExercise(exercise));
  },
  deleteExercise(id) {
    return request(async () => {
      await http.delete(`/gym/exercises/${id}`);
    }, "Unable to delete exercise.", () => GymRepositoryMock.deleteExercise(id));
  },
  listPrograms() {
    return request(
      async () => (await http.get<ProgramTemplate[]>("/gym/programs")).data,
      "Unable to load programs.",
      () => GymRepositoryMock.listPrograms()
    );
  },
  getProgram(id) {
    return request(async () => {
      const response = await http.get<ProgramTemplate>(`/gym/programs/${id}`, {
        validateStatus: (status) => status === 200 || status === 404,
      });
      return response.status === 404 ? undefined : response.data;
    }, "Unable to load program.", () => GymRepositoryMock.getProgram(id));
  },
  saveProgram(program) {
    return request(async () => {
      await http.put(`/gym/programs/${program.id}`, program);
    }, "Unable to save program.", () => GymRepositoryMock.saveProgram(program));
  },
  duplicateProgram(id) {
    return request(async () => {
      await http.post(`/gym/programs/${id}/duplicate`);
    }, "Unable to duplicate program.", () => GymRepositoryMock.duplicateProgram(id));
  },
  deleteProgram(id) {
    return request(async () => {
      await http.delete(`/gym/programs/${id}`);
    }, "Unable to delete program.", () => GymRepositoryMock.deleteProgram(id));
  },
  listWorkouts() {
    return request(
      async () => (await http.get<WorkoutSession[]>("/gym/workouts")).data,
      "Unable to load workouts.",
      () => GymRepositoryMock.listWorkouts()
    ).then((workouts) => workouts.map((workout) => normalizeWorkoutSession(workout)));
  },
  getWorkout(id) {
    return request(
      async () => {
        const response = await http.get<WorkoutSession>(`/gym/workouts/${id}`, {
          validateStatus: (status) => status === 200 || status === 404,
        });
        return response.status === 404 ? undefined : response.data;
      },
      "Unable to load workout.",
      () => GymRepositoryMock.getWorkout(id)
    ).then((workout) => (workout ? normalizeWorkoutSession(workout) : undefined));
  },
  saveWorkout(workout) {
    const normalizedWorkout = normalizeWorkoutSession(workout);
    const validationErrors = validateWorkoutSession(normalizedWorkout);

    if (validationErrors.length > 0) {
      throw new GymApiError(validationErrors[0]);
    }

    return request(async () => {
      await http.put(`/gym/workouts/${normalizedWorkout.id}`, normalizedWorkout);
    }, "Unable to save workout.", () => GymRepositoryMock.saveWorkout(normalizedWorkout));
  },
  deleteWorkout(id) {
    return request(async () => {
      await http.delete(`/gym/workouts/${id}`);
    }, "Unable to delete workout.", () => GymRepositoryMock.deleteWorkout(id));
  },
  listBodyWeight() {
    return request(
      async () => (await http.get<BodyWeightEntry[]>("/gym/body-weight")).data,
      "Unable to load body weight entries.",
      () => GymRepositoryMock.listBodyWeight()
    );
  },
  addBodyWeight(entry) {
    return request(async () => {
      await http.post("/gym/body-weight", entry);
    }, "Unable to save body weight entry.", () => GymRepositoryMock.addBodyWeight(entry));
  },
  deleteBodyWeight(id) {
    return request(async () => {
      await http.delete(`/gym/body-weight/${id}`);
    }, "Unable to delete body weight entry.", () => GymRepositoryMock.deleteBodyWeight(id));
  },
  listMeasurements() {
    return request(
      async () => (await http.get<MeasurementEntry[]>("/gym/measurements")).data,
      "Unable to load body measurements.",
      () => GymRepositoryMock.listMeasurements()
    );
  },
  saveMeasurement(entry) {
    return request(async () => {
      await http.post("/gym/measurements", entry);
    }, "Unable to save body measurements.", () => GymRepositoryMock.saveMeasurement(entry));
  },
  deleteMeasurement(id) {
    return request(async () => {
      await http.delete(`/gym/measurements/${id}`);
    }, "Unable to delete body measurements.", () => GymRepositoryMock.deleteMeasurement(id));
  },
  getNutritionDay(date) {
    return request(
      async () => {
        const response = await http.get<NutritionDaySummary>(`/gym/nutrition/${date}`, {
          validateStatus: (status) => status === 200 || status === 404,
        });
        return response.status === 404 ? undefined : response.data;
      },
      "Unable to load nutrition entry.",
      () => GymRepositoryMock.getNutritionDay(date)
    );
  },
  upsertNutritionDay(day) {
    return request(
      async () => {
        await http.put(`/gym/nutrition/${day.date}`, day);
      },
      "Unable to save nutrition entry.",
      () => GymRepositoryMock.upsertNutritionDay(day)
    );
  },
  listNutritionRange(from, to) {
    return request(
      async () =>
        (await http.get<NutritionDaySummary[]>("/gym/nutrition", { params: { from, to } })).data,
      "Unable to load nutrition history.",
      () => GymRepositoryMock.listNutritionRange(from, to)
    );
  },
  listMealTemplates() {
    return request(
      async () => (await http.get<MealTemplate[]>("/gym/meal-templates")).data,
      "Unable to load meal templates.",
      () => GymRepositoryMock.listMealTemplates()
    );
  },
  saveMealTemplates(templates) {
    return request(
      async () => {
        await http.put("/gym/meal-templates", templates);
      },
      "Unable to save meal templates.",
      () => GymRepositoryMock.saveMealTemplates(templates)
    );
  },
  getRecoveryDay(date) {
    return request(
      async () => {
        const response = await http.get<RecoveryEntry>(`/gym/recovery/${date}`, {
          validateStatus: (status) => status === 200 || status === 404,
        });
        return response.status === 404 ? undefined : response.data;
      },
      "Unable to load recovery entry.",
      () => GymRepositoryMock.getRecoveryDay(date)
    );
  },
  upsertRecoveryDay(day) {
    return request(
      async () => {
        await http.put(`/gym/recovery/${day.date}`, day);
      },
      "Unable to save recovery entry.",
      () => GymRepositoryMock.upsertRecoveryDay(day)
    );
  },
  listRecoveryRange(from, to) {
    return request(
      async () =>
        (await http.get<RecoveryEntry[]>("/gym/recovery", { params: { from, to } })).data,
      "Unable to load recovery history.",
      () => GymRepositoryMock.listRecoveryRange(from, to)
    );
  },
  listGoals() {
    return request(
      async () => (await http.get<Goal[]>("/gym/goals")).data,
      "Unable to load goals.",
      () => GymRepositoryMock.listGoals()
    );
  },
  saveGoal(goal) {
    return request(
      async () => {
        await http.put(`/gym/goals/${goal.id}`, goal);
      },
      "Unable to save goal.",
      () => GymRepositoryMock.saveGoal(goal)
    );
  },
};
