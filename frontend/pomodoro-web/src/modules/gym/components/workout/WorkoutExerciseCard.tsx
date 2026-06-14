import styles from "./WorkoutExerciseCard.module.scss";
import { useI18n } from "@/i18n/useI18n";
import { WorkoutExercise } from "../../domain/types";
import { Badge } from "../common/Badge";

type WorkoutExerciseCardProps = {
  name: string;
  exercise: WorkoutExercise;
  children?: React.ReactNode;
};

export function WorkoutExerciseCard({
  name,
  exercise,
  children,
}: WorkoutExerciseCardProps) {
  const { t } = useI18n();

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h4>{name}</h4>
          <p className={styles.muted}>{t("gym.workout.target", { target: exercise.target })}</p>
        </div>
        <Badge variant={exercise.hitTarget ? "good" : "bad"}>
          {exercise.hitTarget ? t("gym.workout.targetHit") : t("gym.workout.targetMissed")}
        </Badge>
      </div>
      {children}
    </div>
  );
}
