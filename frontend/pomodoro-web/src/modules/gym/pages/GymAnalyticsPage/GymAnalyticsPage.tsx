import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { StatePanel } from "@/components/state/StatePanel";
import { useI18n } from "@/i18n/useI18n";
import styles from "./GymAnalyticsPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { SectionHeader } from "../../components/common/SectionHeader";
import { MiniBarChart } from "../../components/charts/MiniBarChart";
import {
  buildGymAnalytics,
  getGymAnalyticsPresetRange,
  GymAnalyticsRangePreset,
} from "../../domain/analytics";
import {
  BodyWeightEntry,
  Exercise,
  NutritionDaySummary,
  RecoveryEntry,
  UserProfile,
  WorkoutSession,
} from "../../domain/types";
import { getTodayDate } from "../../domain/goals";

type Snapshot = {
  user: UserProfile | null;
  exercises: Exercise[];
  workouts: WorkoutSession[];
  bodyWeight: BodyWeightEntry[];
  nutrition: NutritionDaySummary[];
  recovery: RecoveryEntry[];
};

const rangePresets: GymAnalyticsRangePreset[] = ["30d", "90d", "all", "custom"];

export function GymAnalyticsPage() {
  const { t, formatDate, formatNumber, translateValue } = useI18n();
  const today = getTodayDate();
  const defaultRange = getGymAnalyticsPresetRange("30d", today);
  const [preset, setPreset] = useState<GymAnalyticsRangePreset>("30d");
  const [customStartDate, setCustomStartDate] = useState(defaultRange.startDate);
  const [customEndDate, setCustomEndDate] = useState(defaultRange.endDate);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  async function loadSnapshot() {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const historyStart = "2000-01-01";
      const [user, exercises, workouts, bodyWeight, nutrition, recovery] = await Promise.all([
        gymRepository.getUser(),
        gymRepository.listExercises(),
        gymRepository.listWorkouts(),
        gymRepository.listBodyWeight(),
        gymRepository.listNutritionRange(historyStart, today),
        gymRepository.listRecoveryRange(historyStart, today),
      ]);

      setSnapshot({
        user,
        exercises,
        workouts,
        bodyWeight,
        nutrition,
        recovery,
      });
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("gym.analytics.loadError"));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadSnapshot();
  }, [today, t]);

  const selectedRange = useMemo(() => {
    if (preset === "custom") {
      return {
        startDate: customStartDate || defaultRange.startDate,
        endDate: customEndDate || today,
      };
    }

    return getGymAnalyticsPresetRange(preset, today);
  }, [customEndDate, customStartDate, defaultRange.startDate, preset, today]);

  const analytics = useMemo(() => {
    if (!snapshot) {
      return null;
    }

    return buildGymAnalytics({
      workouts: snapshot.workouts,
      bodyWeight: snapshot.bodyWeight,
      nutrition: snapshot.nutrition,
      recovery: snapshot.recovery,
      exercises: snapshot.exercises,
      user: snapshot.user,
      startDate: selectedRange.startDate,
      endDate: selectedRange.endDate,
      preset,
      today,
    });
  }, [preset, selectedRange.endDate, selectedRange.startDate, snapshot, today]);

  const exercisesById = useMemo(() => {
    return new Map(snapshot?.exercises.map((exercise) => [exercise.id, exercise]) ?? []);
  }, [snapshot]);

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.analytics.title")}
        subtitle={t("gym.analytics.subtitle")}
        actions={
          <div className={styles.headerActions}>
            <Button variant="secondary" onClick={() => void loadSnapshot()}>
              {t("gym.analytics.refresh")}
            </Button>
            <Link to="/gym">
              <Button variant="secondary">{t("common.back")}</Button>
            </Link>
          </div>
        }
      />

      <Card>
        <div className={styles.filters}>
          <div className={styles.filterGroup}>
            <span className={styles.filterLabel}>{t("gym.analytics.range")}</span>
            <div className={styles.presetRow}>
              {rangePresets.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={option === preset ? styles.presetActive : styles.presetButton}
                  onClick={() => {
                    setPreset(option);
                    if (option !== "custom") {
                      const nextRange = getGymAnalyticsPresetRange(option, today);
                      setCustomStartDate(nextRange.startDate);
                      setCustomEndDate(nextRange.endDate);
                    }
                  }}
                >
                  {t(`gym.analytics.preset.${option}`)}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.dateRow}>
            <label className={styles.dateField}>
              <span>{t("gym.analytics.startDate")}</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(event) => {
                  setPreset("custom");
                  setCustomStartDate(event.target.value);
                }}
              />
            </label>

            <label className={styles.dateField}>
              <span>{t("gym.analytics.endDate")}</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(event) => {
                  setPreset("custom");
                  setCustomEndDate(event.target.value);
                }}
              />
            </label>
          </div>

          {analytics ? (
            <p className={styles.rangeMeta}>
              {t("gym.analytics.rangeSummary", {
                start: formatDate(analytics.range.startDate, { dateStyle: "medium" }),
                end: formatDate(analytics.range.endDate, { dateStyle: "medium" }),
                days: formatNumber(analytics.range.days),
              })}
            </p>
          ) : null}
        </div>
      </Card>

      {isLoading ? (
        <StatePanel
          status={t("common.state.loading")}
          title={t("gym.analytics.loading")}
          body={t("common.state.loadingHint")}
          tone="loading"
          appearance="light"
        />
      ) : null}

      {!isLoading && errorMessage ? (
        <StatePanel
          status={t("common.state.error")}
          title={t("gym.analytics.loadError")}
          body={errorMessage}
          tone="error"
          appearance="light"
          actions={(
            <Button variant="secondary" onClick={() => void loadSnapshot()}>
              {t("common.retry")}
            </Button>
          )}
        />
      ) : null}

      {!isLoading && analytics && !analytics.hasAnyData ? (
        <EmptyState
          title={t("gym.analytics.emptyTitle")}
          body={t("gym.analytics.emptyBody")}
        >
          <Link to="/gym">
            <Button>{t("common.back")}</Button>
          </Link>
        </EmptyState>
      ) : null}

      {!isLoading && analytics && analytics.hasAnyData ? (
        <>
          <section className={styles.summaryGrid}>
            <Card>
              <h3>{t("gym.analytics.training.title")}</h3>
              <div className={styles.metricStack}>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.training.workouts")}</p>
                  <strong>{formatNumber(analytics.summary.workoutCount)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.training.volume")}</p>
                  <strong>{formatNumber(analytics.summary.totalVolume)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.training.weeklyRate")}</p>
                  <strong>{analytics.summary.workoutsPerWeek.toFixed(1)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.training.streak")}</p>
                  <strong>{formatNumber(analytics.summary.currentStreak)}</strong>
                </div>
              </div>
            </Card>

            <Card>
              <h3>{t("gym.analytics.prs.title")}</h3>
              <div className={styles.metricStack}>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.prs.workouts")}</p>
                  <strong>{formatNumber(analytics.summary.prWorkoutCount)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.prs.badges")}</p>
                  <strong>{formatNumber(analytics.summary.prBadgeCount)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.prs.topLift")}</p>
                  <strong>
                    {analytics.summary.topProgressExerciseId
                      ? translateValue(
                          "exercise",
                          exercisesById.get(analytics.summary.topProgressExerciseId)?.name ??
                            analytics.summary.topProgressExerciseId
                        )
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.prs.delta")}</p>
                  <strong>
                    {analytics.summary.topProgressDelta != null
                      ? `${formatNumber(analytics.summary.topProgressDelta, {
                          maximumFractionDigits: 1,
                        })} ${translateValue("unit", "kg")}`
                      : "-"}
                  </strong>
                </div>
              </div>
            </Card>

            <Card>
              <h3>{t("gym.analytics.body.title")}</h3>
              <div className={styles.metricStack}>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.body.current")}</p>
                  <strong>
                    {analytics.summary.currentWeight != null
                      ? `${formatNumber(analytics.summary.currentWeight, {
                          maximumFractionDigits: 1,
                        })} ${translateValue("unit", "kg")}`
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.body.change")}</p>
                  <strong>
                    {analytics.summary.bodyWeightChange != null
                      ? `${formatNumber(analytics.summary.bodyWeightChange, {
                          maximumFractionDigits: 1,
                          signDisplay: "always",
                        })} ${translateValue("unit", "kg")}`
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.body.avg")}</p>
                  <strong>
                    {analytics.summary.currentWeightMovingAverage != null
                      ? `${formatNumber(analytics.summary.currentWeightMovingAverage, {
                          maximumFractionDigits: 1,
                        })} ${translateValue("unit", "kg")}`
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.body.entries")}</p>
                  <strong>{formatNumber(analytics.summary.bodyWeightEntries)}</strong>
                </div>
              </div>
            </Card>

            <Card>
              <h3>{t("gym.analytics.nutrition.title")}</h3>
              <div className={styles.metricStack}>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.nutrition.days")}</p>
                  <strong>{formatNumber(analytics.summary.nutritionLoggedDays)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.nutrition.targetHits")}</p>
                  <strong>
                    {analytics.summary.proteinTarget != null
                      ? `${formatNumber(analytics.summary.proteinHitDays)} / ${formatNumber(
                          analytics.summary.nutritionLoggedDays
                        )}`
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.nutrition.adherence")}</p>
                  <strong>
                    {analytics.summary.proteinAdherenceRate != null
                      ? `${formatNumber(analytics.summary.proteinAdherenceRate)}%`
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.nutrition.avgProtein")}</p>
                  <strong>
                    {analytics.summary.averageProtein != null
                      ? `${formatNumber(analytics.summary.averageProtein)} ${translateValue(
                          "unit",
                          "g"
                        )}`
                      : "-"}
                  </strong>
                </div>
              </div>
            </Card>

            <Card>
              <h3>{t("gym.analytics.recovery.title")}</h3>
              <div className={styles.metricStack}>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.recovery.days")}</p>
                  <strong>{formatNumber(analytics.summary.recoveryLoggedDays)}</strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.recovery.sleep")}</p>
                  <strong>
                    {analytics.summary.averageSleepHours != null
                      ? `${formatNumber(analytics.summary.averageSleepHours, {
                          maximumFractionDigits: 1,
                        })}h`
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.recovery.steps")}</p>
                  <strong>
                    {analytics.summary.averageSteps != null
                      ? formatNumber(analytics.summary.averageSteps)
                      : "-"}
                  </strong>
                </div>
                <div>
                  <p className={styles.muted}>{t("gym.analytics.recovery.soreness")}</p>
                  <strong>
                    {analytics.summary.averageSoreness != null
                      ? formatNumber(analytics.summary.averageSoreness, {
                          maximumFractionDigits: 1,
                        })
                      : "-"}
                  </strong>
                </div>
              </div>
            </Card>
          </section>

          <section className={styles.trendGrid}>
            <Card>
              <h3>{t("gym.analytics.training.volumeTrend")}</h3>
              {analytics.charts.workoutVolume.length > 0 ? (
                <MiniBarChart data={analytics.charts.workoutVolume} />
              ) : (
                <p className={styles.muted}>{t("gym.analytics.noWorkoutTrend")}</p>
              )}
            </Card>

            <Card>
              <h3>{t("gym.analytics.body.weightTrend")}</h3>
              {analytics.charts.bodyWeight.length > 0 ? (
                <MiniBarChart data={analytics.charts.bodyWeight} />
              ) : (
                <p className={styles.muted}>{t("gym.analytics.noBodyTrend")}</p>
              )}
            </Card>

            <Card>
              <h3>{t("gym.analytics.nutrition.proteinTrend")}</h3>
              {analytics.charts.proteinAdherence.length > 0 ? (
                <MiniBarChart data={analytics.charts.proteinAdherence} />
              ) : (
                <p className={styles.muted}>{t("gym.analytics.noProteinTrend")}</p>
              )}
            </Card>
          </section>

          <Card>
            <h3>{t("gym.analytics.insightsTitle")}</h3>
            {analytics.insights.length > 0 ? (
              <div className={styles.insightList}>
                {analytics.insights.map((insight) => (
                  <div key={`${insight.title}-${insight.detail}`} className={styles.insightItem}>
                    <span
                      className={
                        insight.tone === "good"
                          ? styles.insightGood
                          : insight.tone === "caution"
                            ? styles.insightCaution
                            : styles.insightNeutral
                      }
                    >
                      {t(`gym.analytics.tone.${insight.tone}`)}
                    </span>
                    <div>
                      <strong>{insight.title}</strong>
                      <p className={styles.muted}>{insight.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.muted}>{t("gym.analytics.noInsights")}</p>
            )}
          </Card>
        </>
      ) : null}
    </main>
  );
}
