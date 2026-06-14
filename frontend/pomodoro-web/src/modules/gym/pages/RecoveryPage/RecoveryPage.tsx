import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./RecoveryPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { RecoveryEntry } from "../../domain/types";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export function RecoveryPage() {
  const { t, formatNumber } = useI18n();
  const [entry, setEntry] = useState<RecoveryEntry | null>(null);
  const [weekly, setWeekly] = useState<RecoveryEntry[]>([]);

  const load = () => {
    const today = getTodayDate();
    Promise.all([
      gymRepository.getRecoveryDay(today),
      gymRepository.listRecoveryRange(
        new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10),
        today
      ),
    ]).then(([todayEntry, weekRange]) => {
      setEntry(
        todayEntry ?? {
          id: `rec-${Date.now()}`,
          date: today,
        }
      );
      setWeekly(weekRange);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const weeklySummary = useMemo(() => {
    if (weekly.length === 0) {
      return null;
    }
    const totals = weekly.reduce(
      (acc, item) => {
        acc.sleep += item.sleepHours ?? 0;
        acc.steps += item.steps ?? 0;
        acc.soreness += item.soreness ?? 0;
        return acc;
      },
      { sleep: 0, steps: 0, soreness: 0 }
    );
    return {
      sleep: (totals.sleep / weekly.length).toFixed(1),
      steps: Math.round(totals.steps / weekly.length),
      soreness: (totals.soreness / weekly.length).toFixed(1),
    };
  }, [weekly]);

  const handleSave = async () => {
    if (!entry) {
      return;
    }
    await gymRepository.upsertRecoveryDay(entry);
    load();
  };

  if (!entry) {
    return (
      <main className={styles.page}>
        <SectionHeader title={t("gym.recovery.title")} subtitle={t("gym.recovery.loading")} />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.recovery.title")} subtitle={t("gym.recovery.subtitle")} />

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.recovery.today")}</h3>
          <div className={styles.formGrid}>
            <label>
              {t("gym.recovery.sleepHours")}
              <Input
                type="number"
                value={entry.sleepHours ?? 0}
                onChange={(event) =>
                  setEntry({ ...entry, sleepHours: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.recovery.sleepQuality")}
              <Input
                type="number"
                value={entry.sleepQuality ?? 0}
                onChange={(event) =>
                  setEntry({
                    ...entry,
                    sleepQuality: Number(event.target.value) as RecoveryEntry["sleepQuality"],
                  })
                }
              />
            </label>
            <label>
              {t("gym.recovery.steps")}
              <Input
                type="number"
                value={entry.steps ?? 0}
                onChange={(event) =>
                  setEntry({ ...entry, steps: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.recovery.soreness")}
              <Input
                type="number"
                value={entry.soreness ?? 0}
                onChange={(event) =>
                  setEntry({ ...entry, soreness: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.recovery.injuryNote")}
              <Input
                value={entry.injuryNote ?? ""}
                onChange={(event) =>
                  setEntry({ ...entry, injuryNote: event.target.value })
                }
              />
            </label>
          </div>
          <Button onClick={handleSave}>{t("gym.recovery.save")}</Button>
        </Card>

        <Card>
          <h3>{t("gym.recovery.weeklyAverages")}</h3>
          {weeklySummary ? (
            <div className={styles.summaryGrid}>
              <div>
                <p className={styles.muted}>{t("gym.recovery.sleep")}</p>
                <strong>{weeklySummary.sleep}h</strong>
              </div>
              <div>
                <p className={styles.muted}>{t("gym.recovery.steps")}</p>
                <strong>{formatNumber(weeklySummary.steps)}</strong>
              </div>
              <div>
                <p className={styles.muted}>{t("gym.recovery.soreness")}</p>
                <strong>{weeklySummary.soreness}</strong>
              </div>
            </div>
          ) : (
            <p className={styles.muted}>{t("gym.recovery.noWeeklyData")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
