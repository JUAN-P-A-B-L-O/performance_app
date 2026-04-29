import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./BodyMetricsPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { BodyWeightEntry } from "../../domain/types";
import { calc7DayMovingAverage } from "../../domain/calculations";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";
import { MiniBarChart } from "../../components/charts/MiniBarChart";

export function BodyMetricsPage() {
  const { t, formatDate, formatNumber, translateValue } = useI18n();
  const [entries, setEntries] = useState<BodyWeightEntry[]>([]);
  const [date, setDate] = useState("");
  const [weight, setWeight] = useState(0);

  const refresh = () => {
    gymRepository.listBodyWeight().then((data) => {
      setEntries([...data].sort((a, b) => a.date.localeCompare(b.date)));
    });
  };

  useEffect(() => {
    refresh();
  }, []);

  const movingAverage = useMemo(() => {
    return calc7DayMovingAverage(entries);
  }, [entries]);

  const handleAdd = async () => {
    if (!date || !weight) {
      return;
    }
    await gymRepository.addBodyWeight({
      id: `bw-${Date.now()}`,
      date,
      weight,
    });
    setDate("");
    setWeight(0);
    refresh();
  };

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.body.title")} subtitle={t("gym.body.subtitle")} />

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.body.addEntry")}</h3>
          <div className={styles.formRow}>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Input
              type="number"
              value={weight}
              onChange={(e) => setWeight(Number(e.target.value))}
              placeholder={t("gym.body.weightPlaceholder")}
            />
            <Button onClick={handleAdd}>{t("gym.body.add")}</Button>
          </div>
        </Card>

        <Card>
          <h3>{t("gym.body.movingAverage")}</h3>
          <MiniBarChart
            data={movingAverage.map((item) => ({
              label: formatDate(item.date, { month: "short", day: "numeric" }),
              value: item.avg,
            }))}
          />
        </Card>
      </section>

      <Card>
        <h3>{t("gym.body.entries")}</h3>
        <div className={styles.list}>
          {entries.map((entry) => (
            <div key={entry.id} className={styles.row}>
              <span>{formatDate(entry.date, { dateStyle: "medium" })}</span>
              <strong>
                {formatNumber(entry.weight, { maximumFractionDigits: 1 })} {translateValue("unit", "kg")}
              </strong>
            </div>
          ))}
        </div>
      </Card>
    </main>
  );
}
