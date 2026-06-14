import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./WorkoutDetailPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { Exercise, SetEntry, WorkoutSession } from "../../domain/types";
import { calcWorkoutVolume, getWorkoutPRBadges } from "../../domain/calculations";
import { createWorkoutSet, normalizeWorkoutSession, validateWorkoutSession } from "../../domain/workouts";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";
import { SetRowEditor } from "../../components/workout/SetRowEditor";
import { WorkoutExerciseCard } from "../../components/workout/WorkoutExerciseCard";

export function WorkoutDetailPage() {
  const { t, formatDateTime, formatDuration, formatNumber, translateValue } = useI18n();
  const { workoutId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const shouldStartEditing = Boolean(
    (location.state as { edit?: boolean } | null | undefined)?.edit
  );
  const [workout, setWorkout] = useState<WorkoutSession | null>(null);
  const [draftWorkout, setDraftWorkout] = useState<WorkoutSession | null>(null);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [isLoaded, setIsLoaded] = useState(workoutId == null);
  const [isEditing, setIsEditing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    if (!workoutId) {
      return;
    }

    Promise.all([
      gymRepository.getWorkout(workoutId),
      gymRepository.listWorkouts(),
      gymRepository.listExercises(),
    ])
      .then(([workoutData, workoutList, exerciseList]) => {
        const normalizedWorkout = workoutData ? normalizeWorkoutSession(workoutData) : null;
        setWorkout(normalizedWorkout);
        setDraftWorkout(normalizedWorkout);
        setWorkouts(workoutList);
        setExercises(exerciseList);
        setIsEditing(shouldStartEditing && normalizedWorkout != null);
        setStatusMessage("");
        setErrorMessage("");
        setIsLoaded(true);
      })
      .catch((error) => {
        setErrorMessage(error instanceof Error ? error.message : t("gym.detail.loadError"));
        setIsLoaded(true);
      });
  }, [shouldStartEditing, workoutId, t]);

  const exerciseLookup = useMemo(() => {
    return new Map(exercises.map((exercise) => [exercise.id, exercise]));
  }, [exercises]);

  const activeWorkout = isEditing ? draftWorkout : workout;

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

    try {
      await gymRepository.saveWorkout(newSession);
      navigate(`/gym/workouts/${newSession.id}`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("gym.detail.repeatError"));
    }
  };

  const handleStartEdit = () => {
    if (!workout) {
      return;
    }

    setDraftWorkout(normalizeWorkoutSession(workout));
    setIsEditing(true);
    setErrorMessage("");
    setStatusMessage("");
  };

  const handleCancelEdit = () => {
    setDraftWorkout(workout ? normalizeWorkoutSession(workout) : null);
    setIsEditing(false);
    setErrorMessage("");
  };

  const handleDurationChange = (value: string) => {
    if (!draftWorkout) {
      return;
    }

    setDraftWorkout({
      ...draftWorkout,
      durationMin: value === "" ? undefined : Number(value),
    });
  };

  const handleNotesChange = (value: string) => {
    if (!draftWorkout) {
      return;
    }

    setDraftWorkout({
      ...draftWorkout,
      notes: value,
    });
  };

  const handleSetChange = (
    exerciseId: string,
    setIndex: number,
    updatedSet: SetEntry
  ) => {
    if (!draftWorkout) {
      return;
    }

    const updatedExercises = draftWorkout.exercises.map((exercise) => {
      if (exercise.exerciseId !== exerciseId) {
        return exercise;
      }

      const updatedSets = [...exercise.sets];
      updatedSets[setIndex] = updatedSet;

      return {
        ...exercise,
        hitTarget: updatedSets.every((set) => set.reps > 0),
        sets: updatedSets,
      };
    });

    setDraftWorkout({ ...draftWorkout, exercises: updatedExercises });
  };

  const handleAddSet = (exerciseId: string) => {
    if (!draftWorkout) {
      return;
    }

    setDraftWorkout({
      ...draftWorkout,
      exercises: draftWorkout.exercises.map((exercise) => {
        if (exercise.exerciseId !== exerciseId) {
          return exercise;
        }

        return {
          ...exercise,
          sets: [...exercise.sets, createWorkoutSet(exercise.sets.length + 1)],
        };
      }),
    });
  };

  const handleRemoveSet = (exerciseId: string, setIndex: number) => {
    if (!draftWorkout) {
      return;
    }

    const exercise = draftWorkout.exercises.find((entry) => entry.exerciseId === exerciseId);

    if (!exercise || exercise.sets.length === 1) {
      setErrorMessage(t("gym.detail.lastSetError"));
      return;
    }

    setDraftWorkout({
      ...draftWorkout,
      exercises: draftWorkout.exercises.map((entry) => {
        if (entry.exerciseId !== exerciseId) {
          return entry;
        }

        const updatedSets = entry.sets
          .filter((_, index) => index !== setIndex)
          .map((set, index) => ({
            ...set,
            setNumber: index + 1,
          }));

        return {
          ...entry,
          hitTarget: updatedSets.every((set) => set.reps > 0),
          sets: updatedSets,
        };
      }),
    });
    setErrorMessage("");
  };

  const handleSave = async () => {
    if (!draftWorkout) {
      return;
    }

    const normalizedWorkout = normalizeWorkoutSession(draftWorkout);
    const validationErrors = validateWorkoutSession(normalizedWorkout);

    if (validationErrors.length > 0) {
      setErrorMessage(validationErrors[0]);
      setStatusMessage("");
      return;
    }

    try {
      await gymRepository.saveWorkout(normalizedWorkout);
      setWorkout(normalizedWorkout);
      setDraftWorkout(normalizedWorkout);
      setWorkouts((current) => {
        const next = current.some((entry) => entry.id === normalizedWorkout.id)
          ? current.map((entry) => (entry.id === normalizedWorkout.id ? normalizedWorkout : entry))
          : [...current, normalizedWorkout];

        return next.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      });
      setIsEditing(false);
      setStatusMessage(t("gym.detail.saved"));
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("gym.detail.saveError"));
      setStatusMessage("");
    }
  };

  const handleDelete = async () => {
    if (!workout) {
      return;
    }

    const isConfirmed = window.confirm(t("gym.detail.deleteConfirm"));

    if (!isConfirmed) {
      return;
    }

    try {
      await gymRepository.deleteWorkout(workout.id);
      navigate("/gym/workouts");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("gym.detail.deleteError"));
    }
  };

  if (!isLoaded) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.nav.workouts")}
          subtitle={t("gym.workout.loadingWorkout")}
        />
      </main>
    );
  }

  if (!workout || !activeWorkout) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.nav.workouts")}
          subtitle={errorMessage || t("gym.detail.notFound")}
          actions={
            <Link to="/gym/workouts">
              <Button variant="secondary">{t("gym.detail.backToHistory")}</Button>
            </Link>
          }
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
          <div className={styles.headerActions}>
            <Link to="/gym/workouts">
              <Button variant="secondary">{t("gym.detail.backToHistory")}</Button>
            </Link>
            {isEditing ? (
              <>
                <Button variant="secondary" onClick={handleCancelEdit}>
                  {t("gym.detail.cancel")}
                </Button>
                <Button onClick={handleSave}>{t("gym.detail.save")}</Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={handleStartEdit}>
                  {t("gym.exercise.edit")}
                </Button>
                <Button variant="secondary" onClick={handleDelete}>
                  {t("gym.exercise.delete")}
                </Button>
                <Button variant="secondary" onClick={handleRepeat}>
                  {t("gym.detail.repeat")}
                </Button>
              </>
            )}
          </div>
        }
      />

      {errorMessage ? <p className={styles.errorMessage}>{errorMessage}</p> : null}
      {statusMessage ? <p className={styles.statusMessage}>{statusMessage}</p> : null}

      <Card>
        <div className={styles.metaGrid}>
          <div>
            <p className={styles.muted}>{t("gym.detail.duration")}</p>
            {isEditing ? (
              <Input
                type="number"
                min={1}
                value={activeWorkout.durationMin ?? ""}
                onChange={(event) => handleDurationChange(event.target.value)}
                placeholder={t("gym.detail.durationPlaceholder")}
              />
            ) : (
              <h3>
                {activeWorkout.durationMin == null
                  ? "-"
                  : formatDuration(activeWorkout.durationMin)}
              </h3>
            )}
          </div>
          <div>
            <p className={styles.muted}>{t("gym.detail.totalVolume")}</p>
            <h3>{formatNumber(Math.round(calcWorkoutVolume(activeWorkout)))}</h3>
          </div>
          <div>
            <p className={styles.muted}>{t("gym.detail.programDay")}</p>
            <h3>{activeWorkout.programDayId ?? t("gym.detail.customProgramDay")}</h3>
          </div>
        </div>

        <div className={styles.notesBlock}>
          <p className={styles.muted}>{t("gym.detail.notes")}</p>
          {isEditing ? (
            <Input
              type="text"
              value={activeWorkout.notes ?? ""}
              onChange={(event) => handleNotesChange(event.target.value)}
              placeholder={t("gym.detail.notesPlaceholder")}
            />
          ) : (
            <p className={styles.muted}>
              {activeWorkout.notes
                ? translateValue("workout_note", activeWorkout.notes)
                : t("gym.detail.noNotes")}
            </p>
          )}
        </div>

        <div className={styles.badges}>
          {prBadges.map((badge) => (
            <Badge key={badge} variant="good">
              {translateValue("pr_badge", badge)}
            </Badge>
          ))}
        </div>
      </Card>

      <section className={styles.exerciseList}>
        {activeWorkout.exercises.map((exercise) => (
          <Card key={exercise.exerciseId}>
            {isEditing ? (
              <WorkoutExerciseCard
                name={
                  exerciseLookup.get(exercise.exerciseId)
                    ? translateValue("exercise", exerciseLookup.get(exercise.exerciseId)!.name)
                    : t("gym.workout.defaultExercise")
                }
                exercise={exercise}
              >
                <div className={styles.setEditorList}>
                  {exercise.sets.map((set, index) => (
                    <div key={`${exercise.exerciseId}-${set.setNumber}-${index}`} className={styles.setEditor}>
                      <SetRowEditor
                        entry={set}
                        onChange={(updated) => handleSetChange(exercise.exerciseId, index, updated)}
                      />
                      <Button
                        variant="ghost"
                        className={styles.removeSet}
                        onClick={() => handleRemoveSet(exercise.exerciseId, index)}
                      >
                        {t("gym.detail.removeSet")}
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  variant="ghost"
                  className={styles.addSet}
                  onClick={() => handleAddSet(exercise.exerciseId)}
                >
                  {t("gym.workout.addSet")}
                </Button>
              </WorkoutExerciseCard>
            ) : (
              <>
                <h4>
                  {exerciseLookup.get(exercise.exerciseId)
                    ? translateValue(
                        "exercise",
                        exerciseLookup.get(exercise.exerciseId)!.name
                      )
                    : t("gym.workout.defaultExercise")}
                </h4>
                <p className={styles.muted}>
                  {t("gym.workout.target", { target: exercise.target })}
                </p>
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
              </>
            )}
          </Card>
        ))}
      </section>
    </main>
  );
}
