import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./ProgramBuilderPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { ProgramTemplate } from "../../domain/types";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Button } from "../../components/common/Button";

export function ProgramBuilderPage() {
  const { t, translateValue } = useI18n();
  const [programs, setPrograms] = useState<ProgramTemplate[]>([]);

  const refresh = () => {
    gymRepository.listPrograms().then(setPrograms);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleDuplicate = async (id: string) => {
    await gymRepository.duplicateProgram(id);
    refresh();
  };

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.programs.title")} subtitle={t("gym.programs.subtitle")} />

      <section className={styles.grid}>
        {programs.map((program) => (
          <Card key={program.id}>
            <div className={styles.cardHeader}>
              <div>
                <h3>{translateValue("program", program.name)}</h3>
                <p className={styles.muted}>
                  {t("gym.programs.weeks", { count: program.weeks.length })}
                </p>
              </div>
              <Button variant="secondary" onClick={() => handleDuplicate(program.id)}>
                {t("gym.programs.duplicate")}
              </Button>
            </div>
            {program.weeks.map((week) => (
              <div key={week.weekNumber} className={styles.weekBlock}>
                <strong>{t("gym.programs.week", { number: week.weekNumber })}</strong>
                {week.days.map((day) => (
                  <div key={day.id} className={styles.dayRow}>
                    <span>{translateValue("program_day", day.name)}</span>
                    <span className={styles.muted}>
                      {t("gym.dashboard.exercisesCount", { count: day.exercises.length })}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </Card>
        ))}
      </section>
    </main>
  );
}
