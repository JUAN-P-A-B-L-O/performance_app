import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { StatePanel } from "@/components/state/StatePanel";
import { useI18n } from "@/i18n/useI18n";
import styles from "./WorkoutHistoryPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { WorkoutSession } from "../../domain/types";
import { calcWorkoutVolume, getWorkoutPRBadges } from "../../domain/calculations";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";
import { EmptyState } from "../../components/common/EmptyState";

const rangeOptions = [
  { label: "7d", value: 7 },
  { label: "30d", value: 30 },
  { label: "90d", value: 90 },
];

export function WorkoutHistoryPage() {
  const { t, formatDate, formatDuration, formatNumber, translateValue } = useI18n();
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [range, setRange] = useState(30);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    gymRepository
      .listWorkouts()
      .then((data) => {
        const sorted = [...data].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        setWorkouts(sorted);
      })
      .catch((error) => {
        setErrorMessage(error instanceof Error ? error.message : t("gym.history.loadError"));
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [t]);

  const filtered = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - range);
    return workouts.filter((workout) => new Date(workout.startedAt) >= cutoff);
  }, [workouts, range]);

  const handleDelete = async (workoutId: string) => {
    const isConfirmed = window.confirm(t("gym.history.deleteConfirm"));

    if (!isConfirmed) {
      return;
    }

    try {
      await gymRepository.deleteWorkout(workoutId);
      setWorkouts((current) => current.filter((workout) => workout.id !== workoutId));
      setStatusMessage(t("gym.history.deleted"));
      setErrorMessage("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("gym.history.deleteError"));
      setStatusMessage("");
    }
  };

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.history.title")} subtitle={t("gym.history.subtitle")} />

      <Card>
        {statusMessage ? <p className={styles.statusMessage}>{statusMessage}</p> : null}

        <div className={styles.filters}>
          {rangeOptions.map((option) => (
            <Button
              key={option.value}
              variant={range === option.value ? "primary" : "secondary"}
              onClick={() => setRange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <div className={styles.table}>
          {isLoading ? (
            <StatePanel
              status={t("common.state.loading")}
              title={t("gym.history.loading")}
              body={t("common.state.loadingHint")}
              tone="loading"
            />
          ) : null}

          {!isLoading && errorMessage ? (
            <StatePanel
              status={t("common.state.error")}
              title={t("gym.history.loadError")}
              body={errorMessage}
              tone="error"
              actions={(
                <Link to="/gym">
                  <Button variant="secondary">{t("common.back")}</Button>
                </Link>
              )}
            />
          ) : null}

          {!isLoading && !errorMessage && filtered.length === 0 ? (
            <EmptyState
              title={t("gym.history.emptyTitle")}
              body={t("gym.history.emptyBody")}
            >
              <Link to="/gym">
                <Button>{t("common.back")}</Button>
              </Link>
            </EmptyState>
          ) : null}

          {!isLoading && !errorMessage && filtered.map((workout, index) => {
            const previous = filtered.slice(index + 1);
            const badges = getWorkoutPRBadges(workout, previous);

            return (
              <div key={workout.id} className={styles.row}>
                <Link to={`/gym/workouts/${workout.id}`} className={styles.rowLink}>
                  <div>
                    <strong>{formatDate(workout.startedAt, { dateStyle: "medium" })}</strong>
                    <p className={styles.muted}>
                      {t("gym.history.durationVolume", {
                        duration:
                          workout.durationMin == null ? "-" : formatDuration(workout.durationMin),
                        volume: formatNumber(Math.round(calcWorkoutVolume(workout))),
                      })}
                    </p>
                  </div>
                  <div className={styles.badges}>
                    {badges.length === 0
                      ? ""
                      : badges.map((badge) => (
                          <Badge key={badge} variant="good">
                            {translateValue("pr_badge", badge)}
                          </Badge>
                        ))}
                  </div>
                </Link>

                <div className={styles.actions}>
                  <Link to={`/gym/workouts/${workout.id}`} state={{ edit: true }}>
                    <Button variant="secondary">{t("gym.exercise.edit")}</Button>
                  </Link>
                  <Button variant="secondary" onClick={() => handleDelete(workout.id)}>
                    {t("gym.exercise.delete")}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </main>
  );
}
