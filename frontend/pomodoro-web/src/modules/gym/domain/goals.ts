import {
  BodyWeightEntry,
  Goal,
  NutritionDaySummary,
  WorkoutSession,
} from "./types";

export type SupportedGoalRule =
  | {
      type: "weekly_workouts";
      target: number;
    }
  | {
      type: "weekly_protein_days";
      targetDays: number;
      proteinTarget: number;
    }
  | {
      type: "body_weight";
      direction: "at_most" | "at_least";
      target: number;
      unit: "kg";
    };

export type GoalRule =
  | SupportedGoalRule
  | {
      type: "legacy";
      note: string;
    };

export type GoalDraft = {
  id: string;
  label: string;
  deadline: string;
  status: NonNullable<Goal["status"]>;
  goalType: SupportedGoalRule["type"];
  weeklyWorkoutsTarget: number;
  weeklyProteinDaysTarget: number;
  proteinTarget: number;
  bodyWeightTarget: number;
  bodyWeightDirection: "at_most" | "at_least";
};

export type GoalProgress = {
  goal: Goal;
  rule: GoalRule;
  normalizedStatus: "active" | "paused" | "completed";
  stateLabel: "on_track" | "paused" | "completed" | "overdue";
  percent: number;
  currentValue: number | null;
  targetValue: number | null;
  headline: string;
  detail: string;
  milestone: string;
  deadlineLabel: string;
  isOverdue: boolean;
};

export type GoalProgressContext = {
  workouts: WorkoutSession[];
  bodyWeight: BodyWeightEntry[];
  nutrition: NutritionDaySummary[];
  today?: string;
};

export function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function createEmptyGoalDraft(today = getTodayDate()): GoalDraft {
  return {
    id: "",
    label: "",
    deadline: addDays(today, 56),
    status: "active",
    goalType: "weekly_workouts",
    weeklyWorkoutsTarget: 3,
    weeklyProteinDaysTarget: 5,
    proteinTarget: 170,
    bodyWeightTarget: 77,
    bodyWeightDirection: "at_most",
  };
}

export function parseGoalRule(rule: string): GoalRule {
  const trimmed = rule.trim();

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed.type === "weekly_workouts" && isPositiveInteger(parsed.target)) {
        return {
          type: "weekly_workouts",
          target: parsed.target,
        };
      }
      if (
        parsed.type === "weekly_protein_days" &&
        isPositiveInteger(parsed.targetDays) &&
        isPositiveNumber(parsed.proteinTarget)
      ) {
        return {
          type: "weekly_protein_days",
          targetDays: parsed.targetDays,
          proteinTarget: parsed.proteinTarget,
        };
      }
      if (
        parsed.type === "body_weight" &&
        (parsed.direction === "at_most" || parsed.direction === "at_least") &&
        isPositiveNumber(parsed.target)
      ) {
        return {
          type: "body_weight",
          direction: parsed.direction,
          target: parsed.target,
          unit: "kg",
        };
      }
    } catch {
      return {
        type: "legacy",
        note: rule,
      };
    }
  }

  return {
    type: "legacy",
    note: rule,
  };
}

export function serializeGoalRule(rule: SupportedGoalRule) {
  return JSON.stringify(rule);
}

export function validateGoalDraft(draft: GoalDraft) {
  const errors: string[] = [];

  if (!draft.label.trim()) {
    errors.push("Goal name is required.");
  }

  if (!isIsoDate(draft.deadline)) {
    errors.push("Deadline must be a valid date.");
  }

  if (draft.goalType === "weekly_workouts" && !isPositiveInteger(draft.weeklyWorkoutsTarget)) {
    errors.push("Weekly workouts target must be at least 1.");
  }

  if (draft.goalType === "weekly_protein_days") {
    if (!isPositiveInteger(draft.weeklyProteinDaysTarget) || draft.weeklyProteinDaysTarget > 7) {
      errors.push("Protein goal days must be between 1 and 7.");
    }
    if (!isPositiveNumber(draft.proteinTarget)) {
      errors.push("Protein target must be greater than 0.");
    }
  }

  if (draft.goalType === "body_weight" && !isPositiveNumber(draft.bodyWeightTarget)) {
    errors.push("Body weight target must be greater than 0.");
  }

  return errors;
}

export function draftToGoal(draft: GoalDraft): Goal {
  let rule: SupportedGoalRule;

  if (draft.goalType === "weekly_protein_days") {
    rule = {
      type: "weekly_protein_days",
      targetDays: draft.weeklyProteinDaysTarget,
      proteinTarget: draft.proteinTarget,
    };
  } else if (draft.goalType === "body_weight") {
    rule = {
      type: "body_weight",
      direction: draft.bodyWeightDirection,
      target: draft.bodyWeightTarget,
      unit: "kg",
    };
  } else {
    rule = {
      type: "weekly_workouts",
      target: draft.weeklyWorkoutsTarget,
    };
  }

  return {
    id: draft.id,
    label: draft.label.trim(),
    deadline: draft.deadline,
    rule: serializeGoalRule(rule),
    status: draft.status,
  };
}

export function goalToDraft(goal: Goal, today = getTodayDate()): GoalDraft {
  const draft = createEmptyGoalDraft(today);
  const rule = parseGoalRule(goal.rule);

  draft.id = goal.id;
  draft.label = goal.label;
  draft.deadline = isIsoDate(goal.deadline) ? goal.deadline : draft.deadline;
  draft.status = goal.status ?? "active";

  if (rule.type === "weekly_workouts") {
    draft.goalType = "weekly_workouts";
    draft.weeklyWorkoutsTarget = rule.target;
  }

  if (rule.type === "weekly_protein_days") {
    draft.goalType = "weekly_protein_days";
    draft.weeklyProteinDaysTarget = rule.targetDays;
    draft.proteinTarget = rule.proteinTarget;
  }

  if (rule.type === "body_weight") {
    draft.goalType = "body_weight";
    draft.bodyWeightTarget = rule.target;
    draft.bodyWeightDirection = rule.direction;
  }

  return draft;
}

export function buildGoalProgress(goal: Goal, context: GoalProgressContext): GoalProgress {
  const rule = parseGoalRule(goal.rule);
  const status = goal.status ?? "active";
  const today = context.today ?? getTodayDate();
  const isOverdueByDate =
    status !== "completed" && status !== "paused" && isIsoDate(goal.deadline) && goal.deadline < today;

  if (rule.type === "weekly_workouts") {
    const referenceDate = getReferenceDate(
      today,
      context.workouts.map((item) => item.startedAt.slice(0, 10))
    );
    const current = context.workouts.filter((item) =>
      isWithinTrailingWindow(item.startedAt.slice(0, 10), referenceDate, 6)
    ).length;
    const percent = clampPercent((current / rule.target) * 100);
    const completed = current >= rule.target || status === "completed";

    return {
      goal,
      rule,
      normalizedStatus: completed ? "completed" : status,
      stateLabel: completed ? "completed" : isOverdueByDate ? "overdue" : status === "paused" ? "paused" : "on_track",
      percent: completed ? 100 : percent,
      currentValue: current,
      targetValue: rule.target,
      headline: `${current}/${rule.target} workouts`,
      detail: `Last 7-day window ending ${referenceDate}`,
      milestone:
        current >= rule.target
          ? "Training target hit."
          : `${rule.target - current} workout${rule.target - current === 1 ? "" : "s"} remaining.`,
      deadlineLabel: formatDeadline(goal.deadline),
      isOverdue: !completed && isOverdueByDate,
    };
  }

  if (rule.type === "weekly_protein_days") {
    const referenceDate = getReferenceDate(
      today,
      context.nutrition.map((item) => item.date)
    );
    const window = context.nutrition.filter((item) =>
      isWithinTrailingWindow(item.date, referenceDate, 6)
    );
    const current = window.filter((item) => item.protein >= rule.proteinTarget).length;
    const percent = clampPercent((current / rule.targetDays) * 100);
    const completed = current >= rule.targetDays || status === "completed";

    return {
      goal,
      rule,
      normalizedStatus: completed ? "completed" : status,
      stateLabel: completed ? "completed" : isOverdueByDate ? "overdue" : status === "paused" ? "paused" : "on_track",
      percent: completed ? 100 : percent,
      currentValue: current,
      targetValue: rule.targetDays,
      headline: `${current}/${rule.targetDays} protein days`,
      detail: `${rule.proteinTarget}g protein threshold`,
      milestone:
        current >= rule.targetDays
          ? "Nutrition target hit."
          : `${rule.targetDays - current} day${rule.targetDays - current === 1 ? "" : "s"} remaining.`,
      deadlineLabel: formatDeadline(goal.deadline),
      isOverdue: !completed && isOverdueByDate,
    };
  }

  if (rule.type === "body_weight") {
    const latest = [...context.bodyWeight].sort((a, b) => b.date.localeCompare(a.date))[0];
    const current = latest?.weight ?? null;
    const completed =
      status === "completed" ||
      (current !== null &&
        (rule.direction === "at_most" ? current <= rule.target : current >= rule.target));
    const ratio =
      current === null
        ? 0
        : rule.direction === "at_most"
          ? clampPercent((rule.target / current) * 100)
          : clampPercent((current / rule.target) * 100);
    const delta =
      current === null ? null : Number(Math.abs(current - rule.target).toFixed(1));

    return {
      goal,
      rule,
      normalizedStatus: completed ? "completed" : status,
      stateLabel: completed ? "completed" : isOverdueByDate ? "overdue" : status === "paused" ? "paused" : "on_track",
      percent: completed ? 100 : ratio,
      currentValue: current,
      targetValue: rule.target,
      headline:
        current === null
          ? `Target ${rule.direction === "at_most" ? "<=" : ">="} ${rule.target} kg`
          : `${current.toFixed(1)} / ${rule.target.toFixed(1)} kg`,
      detail:
        current === null
          ? "Add a body weight entry to start tracking this goal."
          : `Latest weigh-in from ${latest.date}`,
      milestone:
        current === null
          ? "No measurement recorded yet."
          : completed
            ? "Body weight target hit."
            : `${delta?.toFixed(1)} kg to go.`,
      deadlineLabel: formatDeadline(goal.deadline),
      isOverdue: !completed && isOverdueByDate,
    };
  }

  return {
    goal,
    rule,
    normalizedStatus: status,
    stateLabel: status === "completed" ? "completed" : isOverdueByDate ? "overdue" : status === "paused" ? "paused" : "on_track",
    percent: status === "completed" ? 100 : 0,
    currentValue: null,
    targetValue: null,
    headline: status === "completed" ? "Goal completed" : "Manual goal",
    detail: rule.note || "Legacy goal rule",
    milestone: "Update this goal to a tracked rule to enable automatic progress.",
    deadlineLabel: formatDeadline(goal.deadline),
    isOverdue: status !== "completed" && isOverdueByDate,
  };
}

export function compareGoalProgress(a: GoalProgress, b: GoalProgress) {
  return goalStateRank(a) - goalStateRank(b) || a.goal.deadline.localeCompare(b.goal.deadline);
}

export function getGoalRuleLabel(rule: GoalRule) {
  if (rule.type === "weekly_workouts") {
    return `${rule.target} workouts in 7 days`;
  }
  if (rule.type === "weekly_protein_days") {
    return `${rule.targetDays} days at ${rule.proteinTarget}g protein`;
  }
  if (rule.type === "body_weight") {
    return `${rule.direction === "at_most" ? "At or below" : "At or above"} ${rule.target} kg`;
  }
  return rule.note || "Legacy rule";
}

function goalStateRank(progress: GoalProgress) {
  switch (progress.stateLabel) {
    case "overdue":
      return 0;
    case "on_track":
      return 1;
    case "paused":
      return 2;
    case "completed":
      return 3;
    default:
      return 4;
  }
}

function formatDeadline(deadline: string) {
  return isIsoDate(deadline) ? deadline : "No deadline";
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isIsoDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`));
}

function getReferenceDate(today: string, dates: string[]) {
  const sorted = [...dates].filter(isIsoDate).sort((a, b) => b.localeCompare(a));
  return sorted[0] ?? today;
}

function isWithinTrailingWindow(date: string, referenceDate: string, daysBack: number) {
  const current = Date.parse(`${date}T00:00:00.000Z`);
  const end = Date.parse(`${referenceDate}T00:00:00.000Z`);

  if (Number.isNaN(current) || Number.isNaN(end) || current > end) {
    return false;
  }

  const start = end - daysBack * 86400000;
  return current >= start;
}

function clampPercent(value: number) {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}
