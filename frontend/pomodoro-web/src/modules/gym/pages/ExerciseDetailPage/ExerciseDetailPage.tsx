import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./ExerciseDetailPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { Exercise, WorkoutSession } from "../../domain/types";
import { detectPRsForExercise, epley1RM } from "../../domain/calculations";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { MiniBarChart } from "../../components/charts/MiniBarChart";

export function ExerciseDetailPage() {
  const { t, formatDate, formatList, formatNumber, translateValue } = useI18n();
  const { exerciseId } = useParams();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);

  useEffect(() => {
    if (!exerciseId) {
      return;
    }
    Promise.all([
      gymRepository.getExercise(exerciseId),
      gymRepository.listWorkouts(),
    ]).then(([exerciseData, workoutData]) => {
      setExercise(exerciseData ?? null);
      setWorkouts(workoutData);
    });
  }, [exerciseId]);

  const relatedWorkouts = useMemo(() => {
    if (!exerciseId) {
      return [];
    }
    return workouts.filter((workout) =>
      workout.exercises.some((item) => item.exerciseId === exerciseId)
    );
  }, [workouts, exerciseId]);

  const prSummary = useMemo(() => {
    if (!exerciseId) {
      return { weightPR: 0, repPR: 0, e1RMPR: 0 };
    }
    return detectPRsForExercise(workouts, exerciseId);
  }, [workouts, exerciseId]);

  const lastSets = useMemo(() => {
    return relatedWorkouts
      .flatMap((workout) =>
        workout.exercises
          .filter((item) => item.exerciseId === exerciseId)
          .flatMap((item) => item.sets)
      )
      .slice(-6)
      .reverse();
  }, [relatedWorkouts, exerciseId]);

  const e1rmTrend = useMemo(() => {
    return relatedWorkouts.map((workout) => {
      const sets = workout.exercises
        .filter((item) => item.exerciseId === exerciseId)
        .flatMap((item) => item.sets);
      const topE1rm = Math.max(
        ...sets.map((set) => epley1RM(set.weight, set.reps)),
        0
      );
      return {
        label: formatDate(workout.startedAt, { month: "short", day: "numeric" }),
        value: Number(topE1rm.toFixed(1)),
      };
    });
  }, [relatedWorkouts, exerciseId, formatDate]);

  if (!exercise) {
    return (
      <main className={styles.page}>
        <SectionHeader title={t("gym.nav.exercises")} subtitle={t("gym.exercise.loading")} />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader
        title={translateValue("exercise", exercise.name)}
        subtitle={translateValue("category", exercise.category)}
        actions={
          <Link to="/gym/exercises">{t("gym.exercise.backToLibrary")}</Link>
        }
      />

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.exercise.info")}</h3>
          <p className={styles.muted}>
            {t("gym.exercise.equipment", {
              value: translateValue("equipment", exercise.equipment),
            })}
          </p>
          <p className={styles.muted}>
            {t("gym.exercise.primary", {
              value:
                exercise.primaryMuscles.length === 0
                  ? "-"
                  : formatList(
                      exercise.primaryMuscles.map((item) => translateValue("muscle", item)),
                      { style: "long", type: "conjunction" }
                    ),
            })}
          </p>
          <p className={styles.muted}>
            {t("gym.exercise.secondary", {
              value:
                exercise.secondaryMuscles.length === 0
                  ? "-"
                  : formatList(
                      exercise.secondaryMuscles.map((item) => translateValue("muscle", item)),
                      { style: "long", type: "conjunction" }
                    ),
            })}
          </p>
          <ul>
            {exercise.cues.map((cue) => (
              <li key={cue}>{translateValue("cue", cue)}</li>
            ))}
          </ul>
          {exercise.variations.length > 0 ? (
            <p className={styles.muted}>
              {formatList(
                exercise.variations.map((item) => translateValue("variation", item)),
                { style: "long", type: "conjunction" }
              )}
            </p>
          ) : null}
          {exercise.mediaUrl ? (
            <a href={exercise.mediaUrl} target="_blank" rel="noreferrer">
              {t("gym.exercise.watchDemo")}
            </a>
          ) : null}
        </Card>

        <Card>
          <h3>{t("gym.exercise.prSummary")}</h3>
          <div className={styles.prGrid}>
            <div>
              <p className={styles.muted}>{t("gym.exercise.weightPr")}</p>
              <h4>
                {formatNumber(prSummary.weightPR, { maximumFractionDigits: 1 })}{" "}
                {translateValue("unit", "kg")}
              </h4>
            </div>
            <div>
              <p className={styles.muted}>{t("gym.exercise.repPr")}</p>
              <h4>{formatNumber(prSummary.repPR)}</h4>
            </div>
            <div>
              <p className={styles.muted}>{t("gym.exercise.e1rmPr")}</p>
              <h4>
                {formatNumber(prSummary.e1RMPR, { maximumFractionDigits: 1 })}{" "}
                {translateValue("unit", "kg")}
              </h4>
            </div>
          </div>
          <MiniBarChart data={e1rmTrend} />
        </Card>
      </section>

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.exercise.lastSets")}</h3>
          <div className={styles.setList}>
            {lastSets.map((set) => (
              <div key={`${set.setNumber}-${set.weight}-${set.reps}`}>
                <Badge>
                  {formatNumber(set.weight, { maximumFractionDigits: 1 })}{" "}
                  {translateValue("unit", "kg")}
                </Badge>{" "}
                ·{" "}
                {t("gym.exercise.lastSetLine", {
                  reps: formatNumber(set.reps),
                  rpe: set.rpe ?? "-",
                })}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3>{t("gym.exercise.recentSessions")}</h3>
          <div className={styles.sessionList}>
            {relatedWorkouts.slice(-3).map((workout) => (
              <div key={workout.id} className={styles.sessionRow}>
                <strong>{formatDate(workout.startedAt, { dateStyle: "medium" })}</strong>
                <span className={styles.muted}>
                  {t("gym.exercise.sessionSets", {
                    count:
                      workout.exercises.find((item) => item.exerciseId === exerciseId)?.sets
                        .length ?? 0,
                  })}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>
    </main>
  );
}
