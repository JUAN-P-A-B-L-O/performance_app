import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./WorkoutHistoryPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { WorkoutSession } from "../../domain/types";
import { calcWorkoutVolume, getWorkoutPRBadges } from "../../domain/calculations";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";

const rangeOptions = [
  { label: "7d", value: 7 },
  { label: "30d", value: 30 },
  { label: "90d", value: 90 },
];

export function WorkoutHistoryPage() {
  const { t, formatDate, formatDuration, formatNumber, translateValue } = useI18n();
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [range, setRange] = useState(30);

  useEffect(() => {
    gymRepository.listWorkouts().then((data) => {
      const sorted = [...data].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
      setWorkouts(sorted);
    });
  }, []);

  const filtered = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - range);
    return workouts.filter((workout) => new Date(workout.startedAt) >= cutoff);
  }, [workouts, range]);

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.history.title")}
        subtitle={t("gym.history.subtitle")}
        actions={
          <Link to="/gym">
            <Button variant="ghost">{t("gym.history.back")}</Button>
          </Link>
        }
      />

      <Card>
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
      {filtered.map((workout, index) => {
            const previous = filtered.slice(index + 1);
            const badges = getWorkoutPRBadges(workout, previous);
            return (
              <Link
                key={workout.id}
                to={`/gym/workouts/${workout.id}`}
                className={styles.row}
              >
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
            );
          })}
        </div>
      </Card>
    </main>
  );
}
