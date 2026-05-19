import { describe, expect, it } from "vitest";
import {
  buildGoalProgress,
  parseGoalRule,
  validateGoalDraft,
} from "@/modules/gym/domain/goals";
import type { Goal } from "@/modules/gym/domain/types";

describe("gym goal domain helpers", () => {
  it("parses structured goal rules and falls back to legacy notes", () => {
    expect(
      parseGoalRule('{"type":"weekly_workouts","target":4}')
    ).toEqual({
      type: "weekly_workouts",
      target: 4,
    });
    expect(
      parseGoalRule('{"type":"weekly_protein_days","targetDays":5,"proteinTarget":170}')
    ).toEqual({
      type: "weekly_protein_days",
      targetDays: 5,
      proteinTarget: 170,
    });
    expect(
      parseGoalRule('{"type":"body_weight","direction":"at_most","target":76.5,"unit":"kg"}')
    ).toEqual({
      type: "body_weight",
      direction: "at_most",
      target: 76.5,
      unit: "kg",
    });
    expect(parseGoalRule("Bench press 100kg x 5")).toEqual({
      type: "legacy",
      note: "Bench press 100kg x 5",
    });
  });

  it("tracks weekly protein goals against the latest 7-day nutrition window", () => {
    const goal: Goal = {
      id: "goal-2",
      label: "Hit 170g protein on 5 of 7 days",
      deadline: "2026-09-30",
      rule: '{"type":"weekly_protein_days","targetDays":5,"proteinTarget":170}',
      status: "active",
    };

    const progress = buildGoalProgress(goal, {
      workouts: [],
      bodyWeight: [],
      nutrition: [
        { id: "d1", date: "2026-05-13", calories: 2000, protein: 172, carbs: 200, fat: 60, waterL: 2 },
        { id: "d2", date: "2026-05-14", calories: 2000, protein: 171, carbs: 200, fat: 60, waterL: 2 },
        { id: "d3", date: "2026-05-15", calories: 2000, protein: 169, carbs: 200, fat: 60, waterL: 2 },
        { id: "d4", date: "2026-05-16", calories: 2000, protein: 180, carbs: 200, fat: 60, waterL: 2 },
        { id: "d5", date: "2026-05-17", calories: 2000, protein: 175, carbs: 200, fat: 60, waterL: 2 },
        { id: "d6", date: "2026-05-18", calories: 2000, protein: 140, carbs: 200, fat: 60, waterL: 2 },
        { id: "d7", date: "2026-05-19", calories: 2000, protein: 190, carbs: 200, fat: 60, waterL: 2 },
      ],
      today: "2026-05-19",
    });

    expect(progress.normalizedStatus).toBe("completed");
    expect(progress.currentValue).toBe(5);
    expect(progress.percent).toBe(100);
    expect(progress.milestone).toBe("Nutrition target hit.");
  });

  it("tracks body weight goals from the latest weigh-in", () => {
    const goal: Goal = {
      id: "goal-3",
      label: "Cut to 76.5kg",
      deadline: "2026-10-31",
      rule: '{"type":"body_weight","direction":"at_most","target":76.5,"unit":"kg"}',
      status: "active",
    };

    const progress = buildGoalProgress(goal, {
      workouts: [],
      bodyWeight: [
        { id: "bw-1", date: "2026-05-12", weight: 78.4 },
        { id: "bw-2", date: "2026-05-19", weight: 76.4 },
      ],
      nutrition: [],
      today: "2026-05-19",
    });

    expect(progress.normalizedStatus).toBe("completed");
    expect(progress.headline).toBe("76.4 / 76.5 kg");
    expect(progress.milestone).toBe("Body weight target hit.");
  });

  it("validates the new protein goal bounds", () => {
    expect(
      validateGoalDraft({
        id: "",
        label: "Protein consistency",
        deadline: "2026-09-30",
        status: "active",
        goalType: "weekly_protein_days",
        weeklyWorkoutsTarget: 3,
        weeklyProteinDaysTarget: 8,
        proteinTarget: 0,
        bodyWeightTarget: 77,
        bodyWeightDirection: "at_most",
      })
    ).toEqual([
      "Protein goal days must be between 1 and 7.",
      "Protein target must be greater than 0.",
    ]);
  });
});
