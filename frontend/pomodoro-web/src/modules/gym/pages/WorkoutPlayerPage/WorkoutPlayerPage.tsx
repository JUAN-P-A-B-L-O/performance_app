import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { StatePanel } from "@/components/state/StatePanel";
import { useI18n } from "@/i18n/useI18n";
import styles from "./WorkoutPlayerPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import {
  Exercise,
  ProgramDay,
  ProgramExercise,
  WorkoutExercise,
  WorkoutSession,
} from "../../domain/types";
import { isProgramExercisePlayable } from "../../domain/programs";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { SetRowEditor } from "../../components/workout/SetRowEditor";
import { WorkoutExerciseCard } from "../../components/workout/WorkoutExerciseCard";
import { RestTimer } from "../../components/workout/RestTimer";

function buildExerciseSets(programExercise: ProgramExercise) {
  return Array.from({ length: programExercise.sets }, (_, index) => ({
    setNumber: index + 1,
    weight: 0,
    reps: 0,
    rpe: 0,
  }));
}

export function WorkoutPlayerPage() {
  const { t, translateValue } = useI18n();
  const { programDayId } = useParams();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [programDay, setProgramDay] = useState<ProgramDay | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [restSignal, setRestSignal] = useState(0);

  const persistSession = (nextSession: WorkoutSession) => {
    setSession(nextSession);
    void gymRepository.saveWorkout(nextSession);
  };

  useEffect(() => {
    if (!programDayId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    Promise.all([
      gymRepository.listPrograms(),
      gymRepository.listExercises(),
      gymRepository.listWorkouts(),
    ]).then(([programs, exerciseList, workoutList]) => {
      const day = programs
        .flatMap((program) => program.weeks.flatMap((week) => week.days))
        .find((item) => item.id === programDayId);
      setProgramDay(day ?? null);
      setExercises(exerciseList);
      setWorkouts(workoutList);
      if (day) {
        const playableExercises = day.exercises.filter((exercise) =>
          isProgramExercisePlayable(exercise)
        );

        if (playableExercises.length === 0) {
          setSession(null);
          setIsLoading(false);
          return;
        }

        const unfinishedSession = [...workoutList]
          .filter((workout) => workout.programDayId === day.id && !workout.endedAt)
          .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];

        if (unfinishedSession) {
          setSession(unfinishedSession);
          setIsLoading(false);
          return;
        }

        const now = new Date().toISOString();
        const built: WorkoutSession = {
          id: `workout-${Date.now()}`,
          startedAt: now,
          programDayId: day.id,
          exercises: playableExercises.map((exercise) => ({
            exerciseId: exercise.exerciseId,
            target: `${exercise.sets}x${exercise.reps}`,
            hitTarget: false,
            sets: buildExerciseSets(exercise),
          })),
        };
        persistSession(built);
      } else {
        setSession(null);
      }
      setIsLoading(false);
    });
  }, [programDayId]);

  const exerciseLookup = useMemo(() => {
    return new Map(exercises.map((exercise) => [exercise.id, exercise]));
  }, [exercises]);

  const lastSession = useMemo(() => {
    if (!programDayId) {
      return undefined;
    }
    return [...workouts]
      .filter((workout) => workout.programDayId === programDayId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  }, [programDayId, workouts]);

  const handleSetChange = (
    exerciseId: string,
    updatedSetIndex: number,
    newSet: WorkoutExercise["sets"][number]
  ) => {
    if (!session) {
      return;
    }
    const updatedExercises = session.exercises.map((exercise) => {
      if (exercise.exerciseId !== exerciseId) {
        return exercise;
      }
      const updatedSets = [...exercise.sets];
      updatedSets[updatedSetIndex] = newSet;
      const hitTarget = updatedSets.every((set) => set.reps > 0);
      return { ...exercise, sets: updatedSets, hitTarget };
    });
    persistSession({ ...session, exercises: updatedExercises });
  };

  const handleAddSet = (exerciseId: string) => {
    if (!session) {
      return;
    }
    const updatedExercises = session.exercises.map((exercise) => {
      if (exercise.exerciseId !== exerciseId) {
        return exercise;
      }
      const nextSetNumber = exercise.sets.length + 1;
      return {
        ...exercise,
        sets: [
          ...exercise.sets,
          { setNumber: nextSetNumber, weight: 0, reps: 0, rpe: 0 },
        ],
      };
    });
    persistSession({ ...session, exercises: updatedExercises });
  };

  const handleAutoFill = () => {
    if (!session || !lastSession) {
      return;
    }
    const updated = session.exercises.map((exercise) => {
      const previous = lastSession.exercises.find(
        (item) => item.exerciseId === exercise.exerciseId
      );
      if (!previous) {
        return exercise;
      }
      return {
        ...exercise,
        sets: exercise.sets.map((set, index) => ({
          ...set,
          weight: previous.sets[index]?.weight ?? set.weight,
          reps: previous.sets[index]?.reps ?? set.reps,
          rpe: previous.sets[index]?.rpe ?? set.rpe,
        })),
      };
    });
    persistSession({ ...session, exercises: updated });
  };

  const handleCopyLastSession = () => {
    if (!session || !lastSession) {
      return;
    }
    persistSession({
      ...lastSession,
      id: session.id,
      startedAt: session.startedAt,
      endedAt: undefined,
      durationMin: undefined,
    });
  };

  const handleFinish = async () => {
    if (!session) {
      return;
    }
    const end = new Date();
    const start = new Date(session.startedAt);
    const durationMin = Math.max(
      1,
      Math.round((end.getTime() - start.getTime()) / 60000)
    );
    const completed = {
      ...session,
      endedAt: end.toISOString(),
      durationMin,
    };
    await gymRepository.saveWorkout(completed);
    navigate(`/gym/workouts/${completed.id}`);
  };

  if (isLoading) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.nav.workouts")}
          subtitle={t("gym.workout.loadingSession")}
        />
        <StatePanel
          status={t("common.state.loading")}
          title={t("gym.workout.loadingSession")}
          body={t("common.state.loadingHint")}
          tone="loading"
        />
      </main>
    );
  }

  if (!programDay) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.nav.workouts")}
          subtitle={t("gym.workout.sessionUnavailable")}
        />
        <StatePanel
          status={t("common.state.empty")}
          title={t("gym.workout.sessionUnavailable")}
          body={t("gym.workout.programDayMissing")}
          tone="empty"
          actions={(
            <Button variant="secondary" onClick={() => navigate("/gym/programs")}>
              {t("gym.programs.title")}
            </Button>
          )}
        />
      </main>
    );
  }

  if (!session) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={`${t("gym.nav.workouts")}: ${translateValue("program_day", programDay.name)}`}
          subtitle={t("gym.workout.sessionUnavailable")}
        />
        <StatePanel
          status={t("common.state.notice")}
          title={t("gym.workout.sessionUnavailable")}
          body={t("gym.workout.programDayIncomplete")}
          tone="empty"
          actions={(
            <Button variant="secondary" onClick={() => navigate("/gym/programs")}>
              {t("gym.programs.title")}
            </Button>
          )}
        />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader
        title={`${t("gym.nav.workouts")}: ${translateValue("program_day", programDay.name)}`}
        subtitle={t("gym.workout.logProgress")}
      />

      <Card>
        <div className={styles.actionsRow}>
          <Button variant="secondary" onClick={handleAutoFill}>
            {t("gym.workout.autoFill")}
          </Button>
          <Button variant="secondary" onClick={handleCopyLastSession}>
            {t("gym.workout.copyLast")}
          </Button>
          <Button onClick={handleFinish}>{t("gym.workout.finish")}</Button>
        </div>
      </Card>

      <RestTimer key={restSignal} autoStart={restSignal > 0} />

      <section className={styles.exerciseGrid}>
        {session.exercises.map((exercise) => {
          const info = exerciseLookup.get(exercise.exerciseId);
          return (
            <WorkoutExerciseCard
              key={exercise.exerciseId}
              name={
                info
                  ? translateValue("exercise", info.name)
                  : t("gym.workout.defaultExercise")
              }
              exercise={exercise}
            >
              <div className={styles.setList}>
                {exercise.sets.map((set, index) => (
                  <SetRowEditor
                    key={`${exercise.exerciseId || "exercise"}-${set.setNumber}-${index}`}
                    entry={set}
                    onChange={(updated) =>
                      handleSetChange(exercise.exerciseId, index, updated)
                    }
                    onSave={() => setRestSignal((prev) => prev + 1)}
                  />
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
          );
        })}
      </section>
    </main>
  );
}
