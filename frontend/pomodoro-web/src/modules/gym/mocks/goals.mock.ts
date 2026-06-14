import { Goal } from "../domain/types";

export const mockGoals: Goal[] = [
  {
    id: "goal-1",
    label: "Train 4 times in 7 days",
    deadline: "2026-12-31",
    rule: JSON.stringify({ type: "weekly_workouts", target: 4 }),
    status: "active",
  },
  {
    id: "goal-2",
    label: "Hit 170g protein on 5 of 7 days",
    deadline: "2026-09-30",
    rule: JSON.stringify({
      type: "weekly_protein_days",
      targetDays: 5,
      proteinTarget: 170,
    }),
    status: "active",
  },
  {
    id: "goal-3",
    label: "Cut to 76.5kg",
    deadline: "2026-10-31",
    rule: JSON.stringify({
      type: "body_weight",
      direction: "at_most",
      target: 76.5,
      unit: "kg",
    }),
    status: "active",
  },
];
