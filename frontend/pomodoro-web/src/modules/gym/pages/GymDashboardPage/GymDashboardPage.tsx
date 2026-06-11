import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DisclosureSection } from "@/components/disclosure/DisclosureSection";
import { useI18n } from "@/i18n/useI18n";
import styles from "./GymDashboardPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import {
  BodyWeightEntry,
  Goal,
  NutritionDaySummary,
  ProgramDay,
  ProgramTemplate,
  UserProfile,
  WorkoutSession,
} from "../../domain/types";
import { calc7DayMovingAverage, calcWorkoutVolume } from "../../domain/calculations";
import { isProgramDayPlayable } from "../../domain/programs";
import { buildGoalProgress, compareGoalProgress, getTodayDate } from "../../domain/goals";
import { Card } from "../../components/common/Card";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Button } from "../../components/common/Button";
import { Badge } from "../../components/common/Badge";
import { MiniBarChart } from "../../components/charts/MiniBarChart";

type TodayPlan = {
  state: "resume" | "start" | "complete_day" | "setup_program";
  badgeLabel: string;
  badgeVariant: "neutral" | "good" | "bad";
  title: string;
  description: string;
  ctaLabel: string;
  ctaTo: string;
  secondaryLabel?: string;
  secondaryTo?: string;
  spotlightDay?: ProgramDay;
  spotlightWorkout?: WorkoutSession;
  supportingDays: ProgramDay[];
};

function getLatestWorkout(workouts: WorkoutSession[]) {
  return [...workouts].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
}

function getNextPlayableDay(
  playableDays: ProgramDay[],
  latestWorkout: WorkoutSession | undefined
) {
  if (playableDays.length === 0) {
    return undefined;
  }

  if (!latestWorkout?.programDayId) {
    return playableDays[0];
  }

  const currentIndex = playableDays.findIndex((day) => day.id === latestWorkout.programDayId);
  if (currentIndex < 0) {
    return playableDays[0];
  }

  return playableDays[(currentIndex + 1) % playableDays.length];
}

export function GymDashboardPage() {
  const { t, formatDate, formatNumber, translateValue } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [programs, setPrograms] = useState<ProgramTemplate[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [bodyWeight, setBodyWeight] = useState<BodyWeightEntry[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [nutritionRange, setNutritionRange] = useState<NutritionDaySummary[]>([]);
  const [nutritionToday, setNutritionToday] =
    useState<NutritionDaySummary | null>(null);
  const today = getTodayDate();

  useEffect(() => {
    Promise.all([
      gymRepository.getUser(),
      gymRepository.listPrograms(),
      gymRepository.listWorkouts(),
      gymRepository.listBodyWeight(),
      gymRepository.listGoals(),
      gymRepository.getNutritionDay(today),
      gymRepository.listNutritionRange("2000-01-01", today),
    ]).then(([
      userData,
      programData,
      workoutData,
      bodyData,
      goalData,
      nutritionData,
      nutritionHistory,
    ]) => {
      setUser(userData);
      setPrograms(programData);
      setWorkouts(workoutData);
      setBodyWeight(bodyData);
      setGoals(goalData);
      setNutritionToday(nutritionData ?? null);
      setNutritionRange(nutritionHistory);
    });
  }, [today]);

  const activeProgram = useMemo(() => {
    return programs.find((program) => program.status !== "archived");
  }, [programs]);

  const activeProgramDays = useMemo<ProgramDay[]>(() => {
    if (!activeProgram) {
      return [];
    }

    return activeProgram.weeks.flatMap((week) => week.days);
  }, [activeProgram]);

  const playableDays = useMemo(
    () => activeProgramDays.filter((day) => isProgramDayPlayable(day)),
    [activeProgramDays]
  );

  const dayLookup = useMemo(() => {
    return new Map(activeProgramDays.map((day) => [day.id, day]));
  }, [activeProgramDays]);

  const activeProgramWorkouts = useMemo(() => {
    return workouts.filter((workout) =>
      workout.programDayId ? dayLookup.has(workout.programDayId) : false
    );
  }, [dayLookup, workouts]);

  const unfinishedWorkout = useMemo(() => {
    return getLatestWorkout(activeProgramWorkouts.filter((workout) => !workout.endedAt));
  }, [activeProgramWorkouts]);

  const latestCompletedWorkout = useMemo(() => {
    return getLatestWorkout(activeProgramWorkouts.filter((workout) => workout.endedAt));
  }, [activeProgramWorkouts]);

  const nextPlayableDay = useMemo(() => {
    return getNextPlayableDay(playableDays, latestCompletedWorkout);
  }, [latestCompletedWorkout, playableDays]);

  const incompleteProgramDay = useMemo(() => {
    return activeProgramDays.find((day) => !isProgramDayPlayable(day));
  }, [activeProgramDays]);

  const todayPlan = useMemo<TodayPlan>(() => {
    if (!activeProgram) {
      return {
        state: "setup_program",
        badgeLabel: t("gym.dashboard.setupBadge"),
        badgeVariant: "neutral",
        title: t("gym.dashboard.setupTitle"),
        description: t("gym.dashboard.setupBody"),
        ctaLabel: t("gym.dashboard.setupAction"),
        ctaTo: "/gym/programs",
        supportingDays: [],
      };
    }

    if (unfinishedWorkout?.programDayId) {
      const spotlightDay = dayLookup.get(unfinishedWorkout.programDayId);

      return {
        state: "resume",
        badgeLabel: t("gym.dashboard.inProgressBadge"),
        badgeVariant: "good",
        title: t("gym.dashboard.resumeTitle", {
          day: spotlightDay
            ? translateValue("program_day", spotlightDay.name)
            : t("gym.nav.workouts"),
        }),
        description: t("gym.dashboard.resumeBody"),
        ctaLabel: t("gym.dashboard.resumeAction"),
        ctaTo: `/gym/workout/start/${unfinishedWorkout.programDayId}`,
        secondaryLabel: t("gym.dashboard.viewHistory"),
        secondaryTo: "/gym/workouts",
        spotlightDay,
        spotlightWorkout: unfinishedWorkout,
        supportingDays: playableDays.filter((day) => day.id !== spotlightDay?.id).slice(0, 2),
      };
    }

    if (nextPlayableDay) {
      return {
        state: "start",
        badgeLabel: t("gym.dashboard.readyBadge"),
        badgeVariant: "neutral",
        title: t("gym.dashboard.startTitle", {
          day: translateValue("program_day", nextPlayableDay.name),
        }),
        description: t("gym.dashboard.startBody"),
        ctaLabel: t("gym.dashboard.start"),
        ctaTo: `/gym/workout/start/${nextPlayableDay.id}`,
        secondaryLabel: t("gym.dashboard.manageProgram"),
        secondaryTo: "/gym/programs",
        spotlightDay: nextPlayableDay,
        supportingDays: playableDays.filter((day) => day.id !== nextPlayableDay.id).slice(0, 2),
      };
    }

    return {
      state: "complete_day",
      badgeLabel: t("gym.dashboard.needsSetupBadge"),
      badgeVariant: "bad",
      title: t("gym.dashboard.completeDayTitle"),
      description: t("gym.dashboard.completeDayBody"),
      ctaLabel: t("gym.dashboard.completeDayAction"),
      ctaTo: "/gym/programs",
      secondaryLabel: incompleteProgramDay ? translateValue("program_day", incompleteProgramDay.name) : undefined,
      spotlightDay: incompleteProgramDay,
      supportingDays: [],
    };
  }, [
    activeProgram,
    dayLookup,
    incompleteProgramDay,
    nextPlayableDay,
    playableDays,
    t,
    translateValue,
    unfinishedWorkout,
  ]);

  const weeklySummary = useMemo(() => {
    const lastSeven = [...workouts]
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
      .slice(0, 7);
    const totalVolume = lastSeven.reduce(
      (total, workout) => total + calcWorkoutVolume(workout),
      0
    );
    return {
      workouts: lastSeven.length,
      volume: Math.round(totalVolume),
    };
  }, [workouts]);

  const weightChart = useMemo(() => {
    const sorted = [...bodyWeight]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
    const moving = calc7DayMovingAverage(sorted);
    return sorted.map((entry, index) => ({
      label: formatDate(entry.date, { month: "short", day: "numeric" }),
      value: entry.weight,
      avg: moving[index]?.avg ?? entry.weight,
    }));
  }, [bodyWeight, formatDate]);

  const subtitleSuffix = user ? `, ${user.nickname}` : "";
  const goalOverview = useMemo(
    () =>
      goals
        .map((goal) =>
          buildGoalProgress(goal, {
            workouts,
            bodyWeight,
            nutrition: nutritionRange,
            today,
          })
        )
        .sort(compareGoalProgress)
        .slice(0, 3),
    [bodyWeight, goals, nutritionRange, today, workouts]
  );

  const quickLinks = [
    { to: "/gym/workouts", label: t("gym.nav.workouts") },
    { to: "/gym/analytics", label: t("gym.nav.analytics") },
    { to: "/gym/recovery", label: t("gym.nav.recovery") },
    { to: "/gym/nutrition", label: t("gym.nav.nutrition") },
    { to: "/gym/body", label: t("gym.nav.body") },
    { to: "/gym/goals", label: t("gym.nav.goals") },
    { to: "/gym/programs", label: t("gym.nav.programs") },
  ];

  const heroMeta = [
    activeProgram
      ? t("gym.dashboard.currentProgram", { name: activeProgram.name || "-" })
      : t("gym.dashboard.currentProgram", { name: "-" }),
    todayPlan.spotlightDay
      ? t("gym.dashboard.exercisesCount", { count: todayPlan.spotlightDay.exercises.length })
      : t("gym.dashboard.noWorkoutReady"),
    todayPlan.spotlightWorkout?.startedAt
      ? t("gym.dashboard.startedAt", {
          time: formatDate(todayPlan.spotlightWorkout.startedAt, {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        })
      : latestCompletedWorkout?.startedAt
        ? t("gym.dashboard.lastSessionAt", {
            date: formatDate(latestCompletedWorkout.startedAt, { dateStyle: "medium" }),
          })
        : t("gym.dashboard.noCompletedYet"),
  ];
  const completedWorkoutCount = workouts.filter((workout) => Boolean(workout.endedAt)).length;
  const totalXp = completedWorkoutCount * 120;
  const level = Math.floor(totalXp / 500) + 1;
  const levelXp = totalXp % 500;
  const levelProgress = Math.round((levelXp / 500) * 100);

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.dashboard.title")}
        subtitle={t("gym.dashboard.subtitle", { suffix: subtitleSuffix })}
      />

      <section className={styles.heroCard}>
        <div className={styles.heroHeader}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>{t("gym.dashboard.todayAction")}</span>
            <h2 className={styles.heroTitle}>{todayPlan.title}</h2>
            <p className={styles.heroDescription}>{todayPlan.description}</p>
          </div>
          <Badge variant={todayPlan.badgeVariant}>{todayPlan.badgeLabel}</Badge>
        </div>

        <div className={styles.heroMeta}>
          {heroMeta.map((item) => (
            <div key={item} className={styles.heroMetaItem}>
              {item}
            </div>
          ))}
        </div>

        <div className={styles.levelCard}>
          <div className={styles.levelBadge}>
            <span>{t("gym.dashboard.level")}</span>
            <strong>{level}</strong>
          </div>
          <div className={styles.levelProgress}>
            <div className={styles.levelCopy}>
              <strong>{t("gym.dashboard.momentum")}</strong>
              <span>{t("gym.dashboard.xpProgress", { current: levelXp, target: 500 })}</span>
            </div>
            <div className={styles.levelTrack}>
              <div className={styles.levelFill} style={{ width: `${levelProgress}%` }} />
            </div>
          </div>
        </div>

        <div className={styles.heroActions}>
          <Link to={todayPlan.ctaTo} className={styles.actionLink}>
            <Button>{todayPlan.ctaLabel}</Button>
          </Link>
          {todayPlan.secondaryLabel && todayPlan.secondaryTo ? (
            <Link to={todayPlan.secondaryTo} className={styles.actionLink}>
              <Button variant="secondary">{todayPlan.secondaryLabel}</Button>
            </Link>
          ) : null}
        </div>

        {todayPlan.supportingDays.length > 0 ? (
          <div className={styles.upNext}>
            <p className={styles.upNextLabel}>{t("gym.dashboard.upNext")}</p>
            <div className={styles.supportingDays}>
              {todayPlan.supportingDays.map((day) => (
                <Link
                  key={day.id}
                  to={`/gym/workout/start/${day.id}`}
                  className={styles.supportingDay}
                >
                  <strong>{translateValue("program_day", day.name)}</strong>
                  <span className={styles.muted}>
                    {t("gym.dashboard.exercisesCount", { count: day.exercises.length })}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <section className={styles.disclosureStack}>
        <DisclosureSection
          title={t("gym.dashboard.quickAccess")}
          hint={t("gym.dashboard.quickAccessSubtitle")}
        >
          <div className={styles.quickLinkList}>
            {quickLinks.map((link) => (
              <Link key={link.to} to={link.to} className={styles.quickLink}>
                {link.label}
              </Link>
            ))}
          </div>
        </DisclosureSection>

        <DisclosureSection
          title={t("gym.dashboard.progressSnapshots")}
          hint={t("gym.dashboard.progressSnapshotsSubtitle")}
        >
          <section className={styles.secondaryGrid}>
            <Card>
              <SectionHeader title={t("gym.dashboard.weeklySummary")} />
              <div className={styles.summaryGrid}>
                <div>
                  <p className={styles.muted}>{t("gym.dashboard.workouts")}</p>
                  <h3>{weeklySummary.workouts}</h3>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.dashboard.totalVolume")}</p>
                  <h3>{weeklySummary.volume}</h3>
                </div>
              </div>
            </Card>

            <Card>
              <SectionHeader
                title={t("gym.dashboard.weightTrend")}
                subtitle={t("gym.dashboard.last14Entries")}
              />
              {weightChart.length > 0 ? (
                <>
                  <MiniBarChart
                    data={weightChart.map((entry) => ({
                      label: entry.label,
                      value: entry.value,
                    }))}
                  />
                  <div className={styles.chartLegend}>
                    <Badge variant="neutral">{t("gym.dashboard.avg7d")}</Badge>
                    <span className={styles.muted}>
                      {formatNumber(weightChart[weightChart.length - 1].avg, {
                        maximumFractionDigits: 1,
                      })}{" "}
                      {translateValue("unit", "kg")}
                    </span>
                  </div>
                </>
              ) : (
                <p className={styles.muted}>{t("gym.dashboard.noWeightData")}</p>
              )}
            </Card>

            <Card>
              <SectionHeader
                title={t("gym.dashboard.goalsTitle")}
                subtitle={t("gym.dashboard.goalsSubtitle")}
                actions={
                  <Link to="/gym/goals">
                    <Button variant="secondary">{t("gym.dashboard.manageGoals")}</Button>
                  </Link>
                }
              />
              <div className={styles.listStack}>
                {goalOverview.length > 0 ? (
                  goalOverview.map((goal) => (
                    <div key={goal.goal.id} className={styles.goalItem}>
                      <div className={styles.goalHeader}>
                        <strong>{goal.goal.label}</strong>
                        <Badge
                          variant={
                            goal.stateLabel === "completed"
                              ? "good"
                              : goal.stateLabel === "overdue"
                                ? "bad"
                                : "neutral"
                          }
                        >
                          {goal.stateLabel === "on_track"
                            ? t("gym.dashboard.goalOnTrack")
                            : goal.stateLabel}
                        </Badge>
                      </div>
                      <p className={styles.muted}>{goal.headline}</p>
                      <div className={styles.progressTrack}>
                        <div
                          className={styles.progressFill}
                          style={{ width: `${goal.percent}%` }}
                        />
                      </div>
                      <p className={styles.mutedSmall}>{goal.milestone}</p>
                    </div>
                  ))
                ) : (
                  <p className={styles.muted}>{t("gym.dashboard.noGoals")}</p>
                )}
              </div>
            </Card>

            <Card>
              <SectionHeader title={t("gym.dashboard.nutritionToday")} />
              {nutritionToday ? (
                <div className={styles.nutritionGrid}>
                  <div>
                    <p className={styles.muted}>{t("gym.dashboard.calories")}</p>
                    <h3>{formatNumber(nutritionToday.calories)}</h3>
                  </div>
                  <div>
                    <p className={styles.muted}>{t("gym.dashboard.protein")}</p>
                    <h3>{formatNumber(nutritionToday.protein)} {translateValue("unit", "g")}</h3>
                  </div>
                  <div>
                    <p className={styles.muted}>{t("gym.dashboard.water")}</p>
                    <h3>
                      {formatNumber(nutritionToday.waterL, { maximumFractionDigits: 1 })}{" "}
                      {translateValue("unit", "L")}
                    </h3>
                  </div>
                  <p className={styles.mutedSmall}>
                    {t("gym.dashboard.target", {
                      calories:
                        user?.settings?.calorieTarget !== undefined
                          ? formatNumber(user.settings.calorieTarget)
                          : "-",
                      protein:
                        user?.settings?.proteinTarget !== undefined
                          ? formatNumber(user.settings.proteinTarget)
                          : "-",
                    })}
                  </p>
                </div>
              ) : (
                <p className={styles.muted}>{t("gym.dashboard.noNutrition")}</p>
              )}
            </Card>
          </section>
        </DisclosureSection>
      </section>
    </main>
  );
}
