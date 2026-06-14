import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./NutritionPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { MealTemplate, NutritionDaySummary } from "../../domain/types";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

export function NutritionPage() {
  const { t, formatNumber, translateValue } = useI18n();
  const [day, setDay] = useState<NutritionDaySummary | null>(null);
  const [templates, setTemplates] = useState<MealTemplate[]>([]);
  const [weekly, setWeekly] = useState<NutritionDaySummary[]>([]);

  useEffect(() => {
    const today = getTodayDate();
    Promise.all([
      gymRepository.getNutritionDay(today),
      gymRepository.listMealTemplates(),
      gymRepository.listNutritionRange(
        new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10),
        today
      ),
    ]).then(([nutritionDay, mealTemplates, weekRange]) => {
      setDay(
        nutritionDay ?? {
          id: `nutrition-${Date.now()}`,
          date: today,
          calories: 0,
          protein: 0,
          carbs: 0,
          fat: 0,
          waterL: 0,
          fiber: 0,
        }
      );
      setTemplates(mealTemplates);
      setWeekly(weekRange);
    });
  }, []);

  const weeklyAverage = useMemo(() => {
    if (weekly.length === 0) {
      return null;
    }
    const totals = weekly.reduce(
      (acc, item) => {
        acc.calories += item.calories;
        acc.protein += item.protein;
        acc.carbs += item.carbs;
        acc.fat += item.fat;
        return acc;
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    return {
      calories: Math.round(totals.calories / weekly.length),
      protein: Math.round(totals.protein / weekly.length),
      carbs: Math.round(totals.carbs / weekly.length),
      fat: Math.round(totals.fat / weekly.length),
    };
  }, [weekly]);

  const handleSave = async () => {
    if (!day) {
      return;
    }
    await gymRepository.upsertNutritionDay(day);
  };

  const applyTemplate = (template: MealTemplate) => {
    if (!day) {
      return;
    }
    setDay({
      ...day,
      calories: day.calories + template.calories,
      protein: day.protein + template.protein,
      carbs: day.carbs + template.carbs,
      fat: day.fat + template.fat,
    });
  };

  if (!day) {
    return (
      <main className={styles.page}>
        <SectionHeader title={t("gym.nutrition.title")} subtitle={t("gym.nutrition.loading")} />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.nutrition.title")} subtitle={t("gym.nutrition.subtitle")} />

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.nutrition.today")}</h3>
          <div className={styles.formGrid}>
            <label>
              {t("gym.nutrition.calories")}
              <Input
                type="number"
                value={day.calories}
                onChange={(event) =>
                  setDay({ ...day, calories: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.nutrition.protein")}
              <Input
                type="number"
                value={day.protein}
                onChange={(event) =>
                  setDay({ ...day, protein: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.nutrition.carbs")}
              <Input
                type="number"
                value={day.carbs}
                onChange={(event) =>
                  setDay({ ...day, carbs: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.nutrition.fat")}
              <Input
                type="number"
                value={day.fat}
                onChange={(event) =>
                  setDay({ ...day, fat: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.nutrition.water")}
              <Input
                type="number"
                value={day.waterL}
                onChange={(event) =>
                  setDay({ ...day, waterL: Number(event.target.value) })
                }
              />
            </label>
            <label>
              {t("gym.nutrition.fiber")}
              <Input
                type="number"
                value={day.fiber ?? 0}
                onChange={(event) =>
                  setDay({ ...day, fiber: Number(event.target.value) })
                }
              />
            </label>
          </div>
          <Button onClick={handleSave}>{t("gym.nutrition.save")}</Button>
        </Card>

        <Card>
          <h3>{t("gym.nutrition.templates")}</h3>
          <div className={styles.templateList}>
            {templates.map((template) => (
              <div key={template.id} className={styles.templateRow}>
                <div>
                  <strong>{translateValue("meal_template", template.name)}</strong>
                  <p className={styles.muted}>
                    {t("gym.nutrition.templateSummary", {
                      calories: formatNumber(template.calories),
                      energy: translateValue("unit", "kcal"),
                      protein: `${formatNumber(template.protein)} ${translateValue("unit", "g")}`,
                      carbs: `${formatNumber(template.carbs)} ${translateValue("unit", "g")}`,
                      fat: `${formatNumber(template.fat)} ${translateValue("unit", "g")}`,
                    })}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => applyTemplate(template)}>
                  {t("gym.nutrition.apply")}
                </Button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3>{t("gym.nutrition.weeklyAverages")}</h3>
          {weeklyAverage ? (
            <div className={styles.averageGrid}>
              <div>
                <p className={styles.muted}>{t("gym.nutrition.calories")}</p>
                <strong>{formatNumber(weeklyAverage.calories)}</strong>
              </div>
              <div>
                <p className={styles.muted}>{t("gym.dashboard.protein")}</p>
                <strong>{formatNumber(weeklyAverage.protein)} {translateValue("unit", "g")}</strong>
              </div>
              <div>
                <p className={styles.muted}>{t("gym.nutrition.carbs")}</p>
                <strong>{formatNumber(weeklyAverage.carbs)} {translateValue("unit", "g")}</strong>
              </div>
              <div>
                <p className={styles.muted}>{t("gym.nutrition.fat")}</p>
                <strong>{formatNumber(weeklyAverage.fat)} {translateValue("unit", "g")}</strong>
              </div>
            </div>
          ) : (
            <p className={styles.muted}>{t("gym.nutrition.noWeeklyData")}</p>
          )}
        </Card>
      </section>
    </main>
  );
}
