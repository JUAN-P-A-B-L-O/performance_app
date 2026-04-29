import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./WorkoutDetailPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { Exercise, WorkoutSession } from "../../domain/types";
import { calcWorkoutVolume, getWorkoutPRBadges } from "../../domain/calculations";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";

export function WorkoutDetailPage() {
  const { t, formatDateTime, formatDuration, formatNumber, translateValue } = useI18n();
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState<WorkoutSession | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);

  useEffect(() => {
    if (!workoutId) {
      return;
    }
    Promise.all([
      gymRepository.getWorkout(workoutId),
      gymRepository.listWorkouts(),
      gymRepository.listExercises(),
    ]).then(([workoutData, workoutList, exerciseList]) => {
      setWorkout(workoutData ?? null);
      setWorkouts(workoutList);
      setExercises(exerciseList);
    });
  }, [workoutId]);

  const exerciseLookup = useMemo(() => {
    return new Map(exercises.map((exercise) => [exercise.id, exercise]));
  }, [exercises]);

  const prBadges = useMemo(() => {
    if (!workout) {
      return [];
    }
    const previous = workouts.filter((item) => item.startedAt < workout.startedAt);
    return getWorkoutPRBadges(workout, previous);
  }, [workout, workouts]);

  const handleRepeat = async () => {
    if (!workout) {
      return;
    }
    const now = new Date().toISOString();
    const newSession: WorkoutSession = {
      ...workout,
      id: `workout-${Date.now()}`,
      startedAt: now,
      endedAt: undefined,
      durationMin: undefined,
    };
    await gymRepository.saveWorkout(newSession);
    navigate(`/gym/workouts/${newSession.id}`);
  };

  if (!workout) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.nav.workouts")}
          subtitle={t("gym.workout.loadingWorkout")}
        />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.detail.title")}
        subtitle={formatDateTime(workout.startedAt)}
        actions={
          <Link to="/gym/workouts">
            <Button variant="ghost">{t("gym.detail.backToHistory")}</Button>
          </Link>
        }
      />

      <Card>
        <div className={styles.metaGrid}>
          <div>
            <p className={styles.muted}>{t("gym.detail.duration")}</p>
            <h3>{workout.durationMin == null ? "-" : formatDuration(workout.durationMin)}</h3>
          </div>
          <div>
            <p className={styles.muted}>{t("gym.detail.totalVolume")}</p>
            <h3>{formatNumber(Math.round(calcWorkoutVolume(workout)))}</h3>
          </div>
          <div>
            <p className={styles.muted}>{t("gym.detail.programDay")}</p>
            <h3>{workout.programDayId ?? t("gym.detail.customProgramDay")}</h3>
          </div>
        </div>
        <p className={styles.muted}>
          {workout.notes
            ? translateValue("workout_note", workout.notes)
            : t("gym.detail.noNotes")}
        </p>
        <div className={styles.badges}>
          {prBadges.map((badge) => (
            <Badge key={badge} variant="good">
              {translateValue("pr_badge", badge)}
            </Badge>
          ))}
        </div>
        <Button variant="secondary" onClick={handleRepeat}>
          {t("gym.detail.repeat")}
        </Button>
      </Card>

      <section className={styles.exerciseList}>
        {workout.exercises.map((exercise) => (
          <Card key={exercise.exerciseId}>
            <h4>
              {exerciseLookup.get(exercise.exerciseId)
                ? translateValue(
                    "exercise",
                    exerciseLookup.get(exercise.exerciseId)!.name
                  )
                : t("gym.workout.defaultExercise")}
            </h4>
            <p className={styles.muted}>{t("gym.workout.target", { target: exercise.target })}</p>
            <div className={styles.setTable}>
              {exercise.sets.map((set) => (
                <div key={set.setNumber} className={styles.setRow}>
                  <span>{t("gym.workout.set", { number: set.setNumber })}</span>
                  <span>
                    {formatNumber(set.weight, { maximumFractionDigits: 1 })}{" "}
                    {translateValue("unit", "kg")}
                  </span>
                  <span>{t("gym.detail.reps", { count: set.reps })}</span>
                  <span>{t("gym.detail.rpe", { value: set.rpe ?? "-" })}</span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </section>
    </main>
  );
}
