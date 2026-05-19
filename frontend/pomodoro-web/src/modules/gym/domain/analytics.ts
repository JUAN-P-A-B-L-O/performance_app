import {
  BodyWeightEntry,
  Exercise,
  NutritionDaySummary,
  RecoveryEntry,
  UserProfile,
  WorkoutSession,
} from "./types";
import {
  calc7DayMovingAverage,
  calcWorkoutVolume,
  epley1RM,
  getWorkoutPRBadges,
} from "./calculations";
import { addDays, getTodayDate } from "./goals";

export type GymAnalyticsRangePreset = "30d" | "90d" | "all" | "custom";

export type GymAnalyticsInsight = {
  tone: "good" | "neutral" | "caution";
  title: string;
  detail: string;
};

export type GymAnalyticsChartPoint = {
  label: string;
  value: number;
};

export type GymAnalyticsSummary = {
  workoutCount: number;
  totalVolume: number;
  averageWorkoutDuration: number | null;
  workoutsPerWeek: number;
  currentStreak: number;
  daysSinceLastWorkout: number | null;
  prWorkoutCount: number;
  prBadgeCount: number;
  topProgressExerciseId: string | null;
  topProgressDelta: number | null;
  bodyWeightEntries: number;
  currentWeight: number | null;
  bodyWeightChange: number | null;
  currentWeightMovingAverage: number | null;
  nutritionLoggedDays: number;
  proteinTarget: number | null;
  proteinHitDays: number;
  proteinAdherenceRate: number | null;
  averageProtein: number | null;
  recoveryLoggedDays: number;
  averageSleepHours: number | null;
  averageSoreness: number | null;
  averageSteps: number | null;
};

export type GymAnalytics = {
  range: {
    startDate: string;
    endDate: string;
    days: number;
    preset: GymAnalyticsRangePreset;
  };
  summary: GymAnalyticsSummary;
  charts: {
    workoutVolume: GymAnalyticsChartPoint[];
    bodyWeight: GymAnalyticsChartPoint[];
    proteinAdherence: GymAnalyticsChartPoint[];
  };
  insights: GymAnalyticsInsight[];
  hasAnyData: boolean;
};

type BuildGymAnalyticsInput = {
  workouts: WorkoutSession[];
  bodyWeight: BodyWeightEntry[];
  nutrition: NutritionDaySummary[];
  recovery: RecoveryEntry[];
  exercises: Exercise[];
  user?: UserProfile | null;
  startDate: string;
  endDate: string;
  preset: GymAnalyticsRangePreset;
  today?: string;
};

function normalizeDateOnly(value: string) {
  return value.includes("T") ? value.slice(0, 10) : value;
}

function parseUtcDate(value: string) {
  return new Date(`${normalizeDateOnly(value)}T00:00:00.000Z`);
}

function diffDays(startDate: string, endDate: string) {
  const start = parseUtcDate(startDate).getTime();
  const end = parseUtcDate(endDate).getTime();
  return Math.max(1, Math.floor((end - start) / 86400000) + 1);
}

function clampRange(startDate: string, endDate: string) {
  const normalizedStart = normalizeDateOnly(startDate);
  const normalizedEnd = normalizeDateOnly(endDate);

  if (normalizedStart <= normalizedEnd) {
    return { startDate: normalizedStart, endDate: normalizedEnd };
  }

  return { startDate: normalizedEnd, endDate: normalizedStart };
}

export function getGymAnalyticsPresetRange(
  preset: GymAnalyticsRangePreset,
  today = getTodayDate()
) {
  if (preset === "90d") {
    return {
      startDate: addDays(today, -89),
      endDate: today,
    };
  }

  if (preset === "all") {
    return {
      startDate: "2000-01-01",
      endDate: today,
    };
  }

  return {
    startDate: addDays(today, -29),
    endDate: today,
  };
}

function isWithinRange(date: string, startDate: string, endDate: string) {
  const value = normalizeDateOnly(date);
  return value >= startDate && value <= endDate;
}

function average(values: number[]) {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function round(value: number | null, fractionDigits = 1) {
  if (value == null || Number.isNaN(value)) {
    return null;
  }

  return Number(value.toFixed(fractionDigits));
}

function getWeekStart(date: string) {
  const value = parseUtcDate(date);
  const day = value.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  value.setUTCDate(value.getUTCDate() + diff);
  return value.toISOString().slice(0, 10);
}

function formatWeekLabel(date: string) {
  const value = parseUtcDate(date);
  return value.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function buildWorkoutVolumeTrend(workouts: WorkoutSession[]) {
  const grouped = new Map<string, number>();

  workouts.forEach((workout) => {
    const weekStart = getWeekStart(workout.startedAt);
    grouped.set(
      weekStart,
      (grouped.get(weekStart) ?? 0) + Math.round(calcWorkoutVolume(workout))
    );
  });

  return [...grouped.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([date, value]) => ({
      label: formatWeekLabel(date),
      value,
    }));
}

function buildBodyWeightTrend(entries: BodyWeightEntry[]) {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  const movingAverage = calc7DayMovingAverage(sorted);

  return movingAverage.slice(-10).map((entry) => ({
    label: formatWeekLabel(entry.date),
    value: entry.avg,
  }));
}

function buildProteinAdherenceTrend(
  entries: NutritionDaySummary[],
  proteinTarget: number | null
) {
  if (!proteinTarget) {
    return [];
  }

  const grouped = new Map<string, { hits: number; total: number }>();

  entries.forEach((entry) => {
    const weekStart = getWeekStart(entry.date);
    const current = grouped.get(weekStart) ?? { hits: 0, total: 0 };
    current.total += 1;
    if (entry.protein >= proteinTarget) {
      current.hits += 1;
    }
    grouped.set(weekStart, current);
  });

  return [...grouped.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([date, value]) => ({
      label: formatWeekLabel(date),
      value: value.total === 0 ? 0 : Math.round((value.hits / value.total) * 100),
    }));
}

function countCurrentWorkoutStreak(workouts: WorkoutSession[]) {
  const workoutDays = Array.from(
    new Set(workouts.map((workout) => normalizeDateOnly(workout.startedAt)))
  ).sort((a, b) => b.localeCompare(a));

  if (workoutDays.length === 0) {
    return 0;
  }

  let streak = 1;

  for (let index = 1; index < workoutDays.length; index += 1) {
    const previous = workoutDays[index - 1];
    const current = workoutDays[index];
    const gap = diffDays(current, previous);

    if (gap === 1) {
      streak += 1;
      continue;
    }

    break;
  }

  return streak;
}

function countDaysSince(date: string, today: string) {
  return Math.max(0, diffDays(date, today) - 1);
}

function summarizePrTrend(workouts: WorkoutSession[]) {
  const sorted = [...workouts].sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  let prWorkoutCount = 0;
  let prBadgeCount = 0;

  sorted.forEach((workout, index) => {
    const badges = getWorkoutPRBadges(workout, sorted.slice(0, index));
    if (badges.length > 0) {
      prWorkoutCount += 1;
      prBadgeCount += badges.length;
    }
  });

  return { prWorkoutCount, prBadgeCount };
}

function summarizeExerciseProgress(workouts: WorkoutSession[]) {
  const byExercise = new Map<string, number[]>();

  [...workouts]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .forEach((workout) => {
      workout.exercises.forEach((exercise) => {
        const topValue = Math.max(
          ...exercise.sets.map((set) => epley1RM(set.weight, set.reps)),
          0
        );
        const values = byExercise.get(exercise.exerciseId) ?? [];
        values.push(topValue);
        byExercise.set(exercise.exerciseId, values);
      });
    });

  let topProgressExerciseId: string | null = null;
  let topProgressDelta: number | null = null;

  byExercise.forEach((values, exerciseId) => {
    if (values.length < 2) {
      return;
    }

    const delta = values[values.length - 1] - values[0];
    if (topProgressDelta == null || delta > topProgressDelta) {
      topProgressExerciseId = exerciseId;
      topProgressDelta = delta;
    }
  });

  return {
    topProgressExerciseId,
    topProgressDelta: round(topProgressDelta, 1),
  };
}

function createInsights(
  summary: GymAnalyticsSummary,
  exercisesById: Map<string, Exercise>,
  today: string
) {
  const insights: GymAnalyticsInsight[] = [];

  if (summary.workoutCount === 0) {
    insights.push({
      tone: "neutral",
      title: "No training data in this range",
      detail: "Widen the dates or log a new workout to unlock training insights.",
    });
  } else {
    insights.push({
      tone: summary.workoutsPerWeek >= 3 ? "good" : "neutral",
      title: "Training consistency",
      detail:
        summary.workoutsPerWeek >= 3
          ? `You averaged ${summary.workoutsPerWeek.toFixed(1)} workouts per week in this range.`
          : `You averaged ${summary.workoutsPerWeek.toFixed(1)} workouts per week. Adding one more session would improve consistency quickly.`,
    });
  }

  if (summary.daysSinceLastWorkout != null && summary.daysSinceLastWorkout >= 8) {
    insights.push({
      tone: "caution",
      title: "Drop-off warning",
      detail: `Your last logged workout was ${summary.daysSinceLastWorkout} days before ${today}.`,
    });
  }

  if (
    summary.topProgressExerciseId &&
    summary.topProgressDelta != null &&
    summary.topProgressDelta > 0
  ) {
    const exerciseName =
      exercisesById.get(summary.topProgressExerciseId)?.name ?? summary.topProgressExerciseId;
    insights.push({
      tone: "good",
      title: "PR momentum",
      detail: `${exerciseName} improved by an estimated ${summary.topProgressDelta.toFixed(1)} kg on e1RM across this range.`,
    });
  }

  if (summary.bodyWeightChange != null) {
    const direction =
      summary.bodyWeightChange > 0.2
        ? "up"
        : summary.bodyWeightChange < -0.2
          ? "down"
          : "steady";
    insights.push({
      tone: direction === "steady" ? "neutral" : "good",
      title: "Body trend",
      detail:
        direction === "steady"
          ? "Body weight stayed relatively stable across the selected range."
          : `Body weight moved ${direction} by ${Math.abs(summary.bodyWeightChange).toFixed(1)} kg.`,
    });
  }

  if (summary.proteinAdherenceRate != null) {
    insights.push({
      tone: summary.proteinAdherenceRate >= 70 ? "good" : "caution",
      title: "Protein adherence",
      detail:
        summary.proteinAdherenceRate >= 70
          ? `You hit your protein target on ${summary.proteinHitDays} of ${summary.nutritionLoggedDays} logged days.`
          : `Protein target adherence is ${summary.proteinAdherenceRate.toFixed(0)}%. This is a high-leverage nutrition fix.`,
    });
  }

  if (summary.averageSleepHours != null || summary.averageSoreness != null) {
    const lowSleep = summary.averageSleepHours != null && summary.averageSleepHours < 7;
    const highSoreness = summary.averageSoreness != null && summary.averageSoreness > 3.5;

    if (lowSleep || highSoreness) {
      insights.push({
        tone: "caution",
        title: "Recovery pressure",
        detail: `Average sleep is ${
          summary.averageSleepHours?.toFixed(1) ?? "-"
        }h and soreness is ${summary.averageSoreness?.toFixed(1) ?? "-"}. Consider reducing fatigue before pushing volume.`,
      });
    }
  }

  return insights.slice(0, 5);
}

export function buildGymAnalytics({
  workouts,
  bodyWeight,
  nutrition,
  recovery,
  exercises,
  user,
  startDate,
  endDate,
  preset,
  today = getTodayDate(),
}: BuildGymAnalyticsInput): GymAnalytics {
  const range = clampRange(startDate, endDate);
  const filteredWorkouts = workouts
    .filter((workout) => isWithinRange(workout.startedAt, range.startDate, range.endDate))
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const filteredBodyWeight = bodyWeight
    .filter((entry) => isWithinRange(entry.date, range.startDate, range.endDate))
    .sort((a, b) => a.date.localeCompare(b.date));
  const filteredNutrition = nutrition
    .filter((entry) => isWithinRange(entry.date, range.startDate, range.endDate))
    .sort((a, b) => a.date.localeCompare(b.date));
  const filteredRecovery = recovery
    .filter((entry) => isWithinRange(entry.date, range.startDate, range.endDate))
    .sort((a, b) => a.date.localeCompare(b.date));

  const exerciseProgress = summarizeExerciseProgress(filteredWorkouts);
  const prSummary = summarizePrTrend(filteredWorkouts);
  const proteinTarget = user?.settings?.proteinTarget ?? null;
  const proteinHitDays =
    proteinTarget == null
      ? 0
      : filteredNutrition.filter((entry) => entry.protein >= proteinTarget).length;
  const averageSleep = average(
    filteredRecovery
      .map((entry) => entry.sleepHours)
      .filter((value): value is number => typeof value === "number")
  );
  const averageSoreness = average(
    filteredRecovery
      .map((entry) => entry.soreness)
      .filter((value): value is number => typeof value === "number")
  );
  const averageSteps = average(
    filteredRecovery
      .map((entry) => entry.steps)
      .filter((value): value is number => typeof value === "number")
  );

  const summary: GymAnalyticsSummary = {
    workoutCount: filteredWorkouts.length,
    totalVolume: Math.round(
      filteredWorkouts.reduce((total, workout) => total + calcWorkoutVolume(workout), 0)
    ),
    averageWorkoutDuration: round(
      average(
        filteredWorkouts
          .map((workout) => workout.durationMin)
          .filter((value): value is number => typeof value === "number")
      ),
      0
    ),
    workoutsPerWeek: Number(
      (filteredWorkouts.length / Math.max(1, diffDays(range.startDate, range.endDate) / 7)).toFixed(1)
    ),
    currentStreak: countCurrentWorkoutStreak(filteredWorkouts),
    daysSinceLastWorkout:
      filteredWorkouts.length > 0
        ? countDaysSince(
            normalizeDateOnly(filteredWorkouts[filteredWorkouts.length - 1].startedAt),
            today
          )
        : null,
    prWorkoutCount: prSummary.prWorkoutCount,
    prBadgeCount: prSummary.prBadgeCount,
    topProgressExerciseId: exerciseProgress.topProgressExerciseId,
    topProgressDelta: exerciseProgress.topProgressDelta,
    bodyWeightEntries: filteredBodyWeight.length,
    currentWeight:
      filteredBodyWeight.length > 0 ? filteredBodyWeight[filteredBodyWeight.length - 1].weight : null,
    bodyWeightChange:
      filteredBodyWeight.length >= 2
        ? round(
            filteredBodyWeight[filteredBodyWeight.length - 1].weight - filteredBodyWeight[0].weight,
            1
          )
        : null,
    currentWeightMovingAverage:
      filteredBodyWeight.length > 0
        ? buildBodyWeightTrend(filteredBodyWeight).slice(-1)[0]?.value ?? null
        : null,
    nutritionLoggedDays: filteredNutrition.length,
    proteinTarget,
    proteinHitDays,
    proteinAdherenceRate:
      proteinTarget == null || filteredNutrition.length === 0
        ? null
        : round((proteinHitDays / filteredNutrition.length) * 100, 0),
    averageProtein: round(average(filteredNutrition.map((entry) => entry.protein)), 0),
    recoveryLoggedDays: filteredRecovery.length,
    averageSleepHours: round(averageSleep, 1),
    averageSoreness: round(averageSoreness, 1),
    averageSteps: round(averageSteps, 0),
  };

  const exercisesById = new Map(exercises.map((exercise) => [exercise.id, exercise]));

  return {
    range: {
      startDate: range.startDate,
      endDate: range.endDate,
      days: diffDays(range.startDate, range.endDate),
      preset,
    },
    summary,
    charts: {
      workoutVolume: buildWorkoutVolumeTrend(filteredWorkouts),
      bodyWeight: buildBodyWeightTrend(filteredBodyWeight),
      proteinAdherence: buildProteinAdherenceTrend(filteredNutrition, proteinTarget),
    },
    insights: createInsights(summary, exercisesById, today),
    hasAnyData:
      filteredWorkouts.length > 0 ||
      filteredBodyWeight.length > 0 ||
      filteredNutrition.length > 0 ||
      filteredRecovery.length > 0,
  };
}
