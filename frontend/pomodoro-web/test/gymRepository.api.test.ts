import { beforeEach, describe, expect, it, vi } from "vitest";

const axiosMocks = vi.hoisted(() => ({
  isAxiosError: vi.fn(),
}));

const httpMocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  delete: vi.fn(),
}));

const fallbackMocks = vi.hoisted(() => ({
  listNutritionRange: vi.fn(),
  listRecoveryRange: vi.fn(),
  listExercises: vi.fn(),
  getExercise: vi.fn(),
  saveExercise: vi.fn(),
  deleteExercise: vi.fn(),
  listWorkouts: vi.fn(),
  getWorkout: vi.fn(),
  saveWorkout: vi.fn(),
  deleteWorkout: vi.fn(),
  listMeasurements: vi.fn(),
  saveMeasurement: vi.fn(),
  deleteMeasurement: vi.fn(),
  duplicateProgram: vi.fn(),
  saveProgram: vi.fn(),
}));

vi.mock("axios", () => ({
  default: axiosMocks,
  isAxiosError: axiosMocks.isAxiosError,
}));

vi.mock("@/api/httpClient", () => ({
  http: {
    get: httpMocks.get,
    post: httpMocks.post,
    put: httpMocks.put,
    delete: httpMocks.delete,
  },
}));

vi.mock("../src/modules/gym/services/gymRepository.mock", () => ({
  GymRepositoryMock: fallbackMocks,
}));

import { GymRepositoryApi } from "@/modules/gym/services/gymRepository.api";

describe("GymRepositoryApi program persistence", () => {
  beforeEach(() => {
    axiosMocks.isAxiosError.mockReset();
    httpMocks.get.mockReset();
    httpMocks.post.mockReset();
    httpMocks.put.mockReset();
    httpMocks.delete.mockReset();
    fallbackMocks.listNutritionRange.mockReset();
    fallbackMocks.listRecoveryRange.mockReset();
    fallbackMocks.listExercises.mockReset();
    fallbackMocks.getExercise.mockReset();
    fallbackMocks.saveExercise.mockReset();
    fallbackMocks.deleteExercise.mockReset();
    fallbackMocks.listWorkouts.mockReset();
    fallbackMocks.getWorkout.mockReset();
    fallbackMocks.saveWorkout.mockReset();
    fallbackMocks.deleteWorkout.mockReset();
    fallbackMocks.listMeasurements.mockReset();
    fallbackMocks.saveMeasurement.mockReset();
    fallbackMocks.deleteMeasurement.mockReset();
    fallbackMocks.duplicateProgram.mockReset();
    fallbackMocks.saveProgram.mockReset();
  });

  it("falls back to the mock repository when listing exercises hits an unavailable route", async () => {
    const exercises = [{ id: "custom-ex-1", name: "Safety Bar Box Squat" }];

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.get.mockRejectedValue({
      response: { status: 404, data: { message: "missing route" } },
    });
    fallbackMocks.listExercises.mockResolvedValue(exercises);

    await expect(GymRepositoryApi.listExercises()).resolves.toEqual(exercises);

    expect(httpMocks.get).toHaveBeenCalledWith("/gym/exercises");
    expect(fallbackMocks.listExercises).toHaveBeenCalledTimes(1);
  });

  it("returns undefined when the API reports that an exercise does not exist", async () => {
    httpMocks.get.mockResolvedValue({
      status: 404,
      data: undefined,
    });

    await expect(GymRepositoryApi.getExercise("missing-exercise")).resolves.toBeUndefined();

    expect(httpMocks.get).toHaveBeenCalledWith("/gym/exercises/missing-exercise", {
      validateStatus: expect.any(Function),
    });
    expect(fallbackMocks.getExercise).not.toHaveBeenCalled();
  });

  it("falls back to local persistence when saving an exercise hits a temporary API outage", async () => {
    const exercise = {
      id: "custom-ex-1",
      name: "Safety Bar Box Squat",
      primaryMuscles: ["Quads"],
      secondaryMuscles: ["Glutes"],
      equipment: "safety squat bar",
      category: "compound",
      difficulty: "intermediate",
      cues: ["Brace hard"],
      variations: ["Pin squat"],
      isCustom: true,
      createdAt: "2026-05-19T00:00:00.000Z",
    };

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.put.mockRejectedValue({
      response: { status: 503, data: { message: "service unavailable" } },
    });
    fallbackMocks.saveExercise.mockResolvedValue(undefined);

    await GymRepositoryApi.saveExercise(exercise);

    expect(httpMocks.put).toHaveBeenCalledWith("/gym/exercises/custom-ex-1", exercise);
    expect(fallbackMocks.saveExercise).toHaveBeenCalledWith(exercise);
  });

  it("surfaces non-fallback exercise deletion errors instead of silently mutating local data", async () => {
    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.delete.mockRejectedValue({
      response: { status: 400, data: { message: "exercise is referenced" } },
    });

    await expect(GymRepositoryApi.deleteExercise("custom-ex-1")).rejects.toMatchObject({
      name: "GymApiError",
      message: "exercise is referenced",
    });
    expect(fallbackMocks.deleteExercise).not.toHaveBeenCalled();
  });

  it("falls back to the mock repository when duplicate is unavailable on the API", async () => {
    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.post.mockRejectedValue({
      response: { status: 404, data: { message: "missing route" } },
    });
    fallbackMocks.duplicateProgram.mockResolvedValue(undefined);

    await GymRepositoryApi.duplicateProgram("program-1");

    expect(httpMocks.post).toHaveBeenCalledWith("/gym/programs/program-1/duplicate");
    expect(fallbackMocks.duplicateProgram).toHaveBeenCalledWith("program-1");
  });

  it("falls back to the mock repository when listing measurements hits an unavailable route", async () => {
    const measurements = [{ id: "measure-1", date: "2024-08-01", waist: 82, photos: [] }];

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.get.mockRejectedValue({
      response: { status: 404, data: { message: "missing route" } },
    });
    fallbackMocks.listMeasurements.mockResolvedValue(measurements);

    await expect(GymRepositoryApi.listMeasurements()).resolves.toEqual(measurements);

    expect(httpMocks.get).toHaveBeenCalledWith("/gym/measurements");
    expect(fallbackMocks.listMeasurements).toHaveBeenCalledTimes(1);
  });

  it("passes the selected date range through when loading nutrition history", async () => {
    const nutrition = [
      { id: "day-1", date: "2026-05-10", calories: 2200, protein: 160, carbs: 220, fat: 70, waterL: 2.5 },
    ];

    httpMocks.get.mockResolvedValue({ data: nutrition });

    await expect(GymRepositoryApi.listNutritionRange("2026-05-01", "2026-05-31")).resolves.toEqual(
      nutrition
    );

    expect(httpMocks.get).toHaveBeenCalledWith("/gym/nutrition", {
      params: { from: "2026-05-01", to: "2026-05-31" },
    });
  });

  it("falls back to the mock repository when loading recovery history hits an unavailable route", async () => {
    const recovery = [{ id: "recovery-1", date: "2026-05-10", sleepHours: 7.5, soreness: 2, steps: 9000 }];

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.get.mockRejectedValue({
      response: { status: 404, data: { message: "missing route" } },
    });
    fallbackMocks.listRecoveryRange.mockResolvedValue(recovery);

    await expect(GymRepositoryApi.listRecoveryRange("2026-05-01", "2026-05-31")).resolves.toEqual(
      recovery
    );

    expect(httpMocks.get).toHaveBeenCalledWith("/gym/recovery", {
      params: { from: "2026-05-01", to: "2026-05-31" },
    });
    expect(fallbackMocks.listRecoveryRange).toHaveBeenCalledWith("2026-05-01", "2026-05-31");
  });

  it("falls back to local persistence when saving measurements hits a temporary API outage", async () => {
    const measurement = {
      id: "measure-1",
      date: "2024-08-01",
      waist: 82,
      chest: 101,
      hips: undefined,
      arms: 36,
      thighs: 58,
      photos: [{ id: "photo-1", takenAt: "2024-08-01", label: "Front", imageUrl: "data:image/png;base64,abc" }],
    };

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.post.mockRejectedValue({
      response: { status: 503, data: { message: "service unavailable" } },
    });
    fallbackMocks.saveMeasurement.mockResolvedValue(undefined);

    await GymRepositoryApi.saveMeasurement(measurement);

    expect(httpMocks.post).toHaveBeenCalledWith("/gym/measurements", measurement);
    expect(fallbackMocks.saveMeasurement).toHaveBeenCalledWith(measurement);
  });

  it("surfaces non-fallback measurement deletion errors instead of silently mutating local data", async () => {
    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.delete.mockRejectedValue({
      response: { status: 400, data: { message: "measurement is locked" } },
    });

    await expect(GymRepositoryApi.deleteMeasurement("measure-1")).rejects.toMatchObject({
      name: "GymApiError",
      message: "measurement is locked",
    });
    expect(fallbackMocks.deleteMeasurement).not.toHaveBeenCalled();
  });

  it("falls back to local persistence when saving a program hits a temporary API outage", async () => {
    const program = {
      id: "program-1",
      name: "Upper Lower",
      status: "active" as const,
      weeks: [],
    };

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.put.mockRejectedValue({
      response: { status: 503, data: { message: "service unavailable" } },
    });
    fallbackMocks.saveProgram.mockResolvedValue(undefined);

    await GymRepositoryApi.saveProgram(program);

    expect(httpMocks.put).toHaveBeenCalledWith("/gym/programs/program-1", program);
    expect(fallbackMocks.saveProgram).toHaveBeenCalledWith(program);
  });

  it("surfaces non-fallback API errors instead of silently writing local data", async () => {
    const program = {
      id: "program-1",
      name: "Upper Lower",
      status: "active" as const,
      weeks: [],
    };

    axiosMocks.isAxiosError.mockReturnValue(true);
    httpMocks.put.mockRejectedValue({
      response: { status: 400, data: { message: "invalid program" } },
    });

    await expect(GymRepositoryApi.saveProgram(program)).rejects.toMatchObject({
      name: "GymApiError",
      message: "invalid program",
    });
    expect(fallbackMocks.saveProgram).not.toHaveBeenCalled();
  });

  it("normalizes workouts returned by the API before exposing them to consumers", async () => {
    httpMocks.get.mockResolvedValue({
      data: [
        {
          id: "workout-1",
          startedAt: "2026-05-19T10:00:00.000Z",
          notes: "  Heavy day  ",
          exercises: [
            {
              exerciseId: "bench-press",
              target: " 3 x 5 ",
              sets: [
                {
                  setNumber: 99,
                  weight: 100,
                  reps: 5.4,
                  rpe: Number.POSITIVE_INFINITY,
                  restSec: 120.7,
                  note: " top set ",
                },
              ],
            },
          ],
        },
      ],
    });

    await expect(GymRepositoryApi.listWorkouts()).resolves.toEqual([
      {
        id: "workout-1",
        startedAt: "2026-05-19T10:00:00.000Z",
        notes: "Heavy day",
        exercises: [
          {
            exerciseId: "bench-press",
            target: "3 x 5",
            hitTarget: true,
            sets: [
              {
                setNumber: 1,
                weight: 100,
                reps: 5,
                rpe: 0,
                restSec: 121,
                note: "top set",
              },
            ],
          },
        ],
      },
    ]);
  });

  it("rejects invalid workouts before attempting API persistence", async () => {
    const workout = {
      id: "workout-1",
      startedAt: "2026-05-19T10:00:00.000Z",
      exercises: [],
    };

    await expect(GymRepositoryApi.saveWorkout(workout)).rejects.toMatchObject({
      name: "GymApiError",
      message: "Workout must include at least one exercise.",
    });

    expect(httpMocks.put).not.toHaveBeenCalled();
    expect(fallbackMocks.saveWorkout).not.toHaveBeenCalled();
  });
});
