import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./GymDashboardPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import {
  BodyWeightEntry,
  NutritionDaySummary,
  ProgramDay,
  ProgramTemplate,
  UserProfile,
  WorkoutSession,
} from "../../domain/types";
import { calc7DayMovingAverage, calcWorkoutVolume } from "../../domain/calculations";
import { isProgramDayPlayable } from "../../domain/programs";
import { Card } from "../../components/common/Card";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Button } from "../../components/common/Button";
import { Badge } from "../../components/common/Badge";
import { MiniBarChart } from "../../components/charts/MiniBarChart";

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export function GymDashboardPage() {
  const { t, formatDate, formatNumber, translateValue } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [programs, setPrograms] = useState<ProgramTemplate[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [bodyWeight, setBodyWeight] = useState<BodyWeightEntry[]>([]);
  const [nutritionToday, setNutritionToday] =
    useState<NutritionDaySummary | null>(null);

  useEffect(() => {
    Promise.all([
      gymRepository.getUser(),
      gymRepository.listPrograms(),
      gymRepository.listWorkouts(),
      gymRepository.listBodyWeight(),
      gymRepository.getNutritionDay(getTodayDate()),
    ]).then(([userData, programData, workoutData, bodyData, nutritionData]) => {
      setUser(userData);
      setPrograms(programData);
      setWorkouts(workoutData);
      setBodyWeight(bodyData);
      setNutritionToday(nutritionData ?? null);
    });
  }, []);

  const nextProgramDays = useMemo<ProgramDay[]>(() => {
    const activeProgram =
      programs.find((program) => program.status !== "archived") ?? programs[0];

    if (!activeProgram) {
      return [];
    }
    return activeProgram.weeks[0]?.days ?? [];
  }, [programs]);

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
  const navItems = [
    { label: t("gym.nav.workouts"), path: "/gym/workouts" },
    { label: t("gym.nav.exercises"), path: "/gym/exercises" },
    { label: t("gym.nav.nutrition"), path: "/gym/nutrition" },
    { label: t("gym.nav.body"), path: "/gym/body" },
    { label: t("gym.nav.recovery"), path: "/gym/recovery" },
    { label: t("gym.nav.programs"), path: "/gym/programs" },
    { label: t("gym.nav.settings"), path: "/gym/settings" },
  ];

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.dashboard.title")}
        subtitle={t("gym.dashboard.subtitle", { suffix: subtitleSuffix })}
        actions={
          <Link to="/gym/workouts">
            <Button variant="secondary">{t("gym.dashboard.viewHistory")}</Button>
          </Link>
        }
      />

      <section className={styles.grid}>
        <Card>
          <SectionHeader
            title={t("gym.dashboard.nextWorkout")}
            subtitle={t("gym.dashboard.pickDay")}
          />
          <div className={styles.listStack}>
            {nextProgramDays.map((day) => (
              <div key={day.id} className={styles.rowBetween}>
                <div>
                  <strong>{translateValue("program_day", day.name)}</strong>
                  <p className={styles.muted}>
                    {t("gym.dashboard.exercisesCount", { count: day.exercises.length })}
                  </p>
                </div>
                {isProgramDayPlayable(day) ? (
                  <Link to={`/gym/workout/start/${day.id}`}>
                    <Button>{t("gym.dashboard.start")}</Button>
                  </Link>
                ) : (
                  <Button disabled variant="secondary">
                    {t("gym.programs.incompleteDay")}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>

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
          <MiniBarChart
            data={weightChart.map((entry) => ({
              label: entry.label,
              value: entry.value,
            }))}
          />
          <div className={styles.chartLegend}>
            <Badge variant="neutral">{t("gym.dashboard.avg7d")}</Badge>
            <span className={styles.muted}>
              {weightChart[weightChart.length - 1]
                ? `${formatNumber(weightChart[weightChart.length - 1].avg, {
                    maximumFractionDigits: 1,
                  })} ${translateValue("unit", "kg")}`
                : "-"}
            </span>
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

      <section className={styles.grid}>
        {navItems.map((item) => (
          <Link key={item.label} to={item.path} className={styles.navCard}>
            <Card>
              <h3>{item.label}</h3>
              <p className={styles.muted}>{t("gym.nav.openModule", { label: item.label })}</p>
            </Card>
          </Link>
        ))}
      </section>
    </main>
  );
}
