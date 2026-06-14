import { describe, expect, it } from "vitest";
import {
  buildGymAnalytics,
  getGymAnalyticsPresetRange,
} from "@/modules/gym/domain/analytics";

describe("gym analytics domain helpers", () => {
  it("returns the full-history preset range from the seeded floor date through today", () => {
    expect(getGymAnalyticsPresetRange("all", "2026-05-19")).toEqual({
      startDate: "2000-01-01",
      endDate: "2026-05-19",
    });
  });

  it("clamps reversed custom dates and summarizes only records inside the selected range", () => {
    const analytics = buildGymAnalytics({
      workouts: [
        {
          id: "workout-in-range",
          startedAt: "2026-05-10T09:00:00.000Z",
          durationMin: 60,
          exercises: [
            {
              exerciseId: "bench",
              target: "3 x 5",
              hitTarget: true,
              sets: [{ setNumber: 1, weight: 100, reps: 5 }],
            },
          ],
        },
        {
          id: "workout-out-of-range",
          startedAt: "2026-04-20T09:00:00.000Z",
          durationMin: 45,
          exercises: [
            {
              exerciseId: "bench",
              target: "3 x 5",
              hitTarget: true,
              sets: [{ setNumber: 1, weight: 90, reps: 5 }],
            },
          ],
        },
      ],
      bodyWeight: [
        { id: "bw-1", date: "2026-05-08", weight: 80 },
        { id: "bw-2", date: "2026-05-10", weight: 79.5 },
        { id: "bw-3", date: "2026-05-12", weight: 79 },
      ],
      nutrition: [
        { id: "nutr-1", date: "2026-05-09", calories: 2200, protein: 160, carbs: 220, fat: 70, waterL: 2.5 },
        { id: "nutr-2", date: "2026-05-11", calories: 2100, protein: 120, carbs: 210, fat: 65, waterL: 2.2 },
        { id: "nutr-3", date: "2026-05-15", calories: 2000, protein: 180, carbs: 200, fat: 60, waterL: 2 },
      ],
      recovery: [
        { id: "rec-1", date: "2026-05-10", sleepHours: 7.5, soreness: 2, steps: 9000 },
        { id: "rec-2", date: "2026-05-16", sleepHours: 6, soreness: 4, steps: 6000 },
      ],
      exercises: [{ id: "bench", name: "Bench Press" }],
      user: {
        id: "user-1",
        name: "Alex",
        nickname: "A",
        height: { value: 180, unit: "cm" },
        goal: "maintenance",
        experience: "intermediate",
        units: { weight: "kg", height: "cm", energy: "calories" },
        activityLevel: "moderate",
        settings: { proteinTarget: 150 },
      },
      startDate: "2026-05-12",
      endDate: "2026-05-08",
      preset: "custom",
      today: "2026-05-15",
    });

    expect(analytics.range).toEqual({
      startDate: "2026-05-08",
      endDate: "2026-05-12",
      days: 5,
      preset: "custom",
    });
    expect(analytics.summary.workoutCount).toBe(1);
    expect(analytics.summary.bodyWeightEntries).toBe(3);
    expect(analytics.summary.bodyWeightChange).toBe(-1);
    expect(analytics.summary.nutritionLoggedDays).toBe(2);
    expect(analytics.summary.proteinHitDays).toBe(1);
    expect(analytics.summary.proteinAdherenceRate).toBe(50);
    expect(analytics.summary.recoveryLoggedDays).toBe(1);
    expect(analytics.charts.proteinAdherence).toEqual([{ label: "May 4", value: 50 }]);
    expect(analytics.hasAnyData).toBe(true);
  });
});
