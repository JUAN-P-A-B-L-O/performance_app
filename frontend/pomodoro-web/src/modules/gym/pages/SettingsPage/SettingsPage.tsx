import { useEffect, useState } from "react";
import { useI18n } from "@/i18n/useI18n";
import styles from "./SettingsPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { UserProfile } from "../../domain/types";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";

export function SettingsPage() {
  const { t, translateValue } = useI18n();
  const [user, setUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    gymRepository.getUser().then(setUser);
  }, []);

  const handleSave = async () => {
    if (!user) {
      return;
    }
    await gymRepository.saveUser(user);
  };

  if (!user) {
    return (
      <main className={styles.page}>
        <SectionHeader title={t("gym.settings.title")} subtitle={t("gym.settings.loading")} />
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader title={t("gym.settings.title")} subtitle={t("gym.settings.subtitle")} />

      <section className={styles.grid}>
        <Card>
          <h3>{t("gym.settings.units")}</h3>
          <div className={styles.formGrid}>
            <label>
              {t("gym.settings.weightUnit")}
              <select
                value={user.units.weight}
                onChange={(event) =>
                  setUser({
                    ...user,
                    units: { ...user.units, weight: event.target.value as UserProfile["units"]["weight"] },
                  })
                }
              >
                <option value="kg">{translateValue("unit", "kg")}</option>
                <option value="lb">{translateValue("unit", "lb")}</option>
              </select>
            </label>
            <label>
              {t("gym.settings.heightUnit")}
              <select
                value={user.units.height}
                onChange={(event) =>
                  setUser({
                    ...user,
                    units: { ...user.units, height: event.target.value as UserProfile["units"]["height"] },
                  })
                }
              >
                <option value="cm">{translateValue("unit", "cm")}</option>
                <option value="ft">{translateValue("unit", "ft")}</option>
              </select>
            </label>
            <label>
              {t("gym.settings.energyUnit")}
              <select
                value={user.units.energy}
                onChange={(event) =>
                  setUser({
                    ...user,
                    units: { ...user.units, energy: event.target.value as UserProfile["units"]["energy"] },
                  })
                }
              >
                <option value="calories">{translateValue("energy", "calories")}</option>
                <option value="kJ">{translateValue("unit", "kJ")}</option>
              </select>
            </label>
          </div>
        </Card>

        <Card>
          <h3>{t("gym.settings.targets")}</h3>
          <div className={styles.formGrid}>
            <label>
              {t("gym.settings.calorieTarget")}
              <Input
                type="number"
                value={user.settings?.calorieTarget ?? 0}
                onChange={(event) =>
                  setUser({
                    ...user,
                    settings: {
                      ...user.settings,
                      calorieTarget: Number(event.target.value),
                    },
                  })
                }
              />
            </label>
            <label>
              {t("gym.settings.proteinTarget")}
              <Input
                type="number"
                value={user.settings?.proteinTarget ?? 0}
                onChange={(event) =>
                  setUser({
                    ...user,
                    settings: {
                      ...user.settings,
                      proteinTarget: Number(event.target.value),
                    },
                  })
                }
              />
            </label>
          </div>
        </Card>

        <Card>
          <h3>{t("gym.settings.preferences")}</h3>
          <div className={styles.formGrid}>
            <label>
              {t("gym.settings.showStreaks")}
              <select
                value={user.settings?.showStreaks ? "yes" : "no"}
                onChange={(event) =>
                  setUser({
                    ...user,
                    settings: {
                      ...user.settings,
                      showStreaks: event.target.value === "yes",
                    },
                  })
                }
              >
                <option value="yes">{t("gym.settings.yes")}</option>
                <option value="no">{t("gym.settings.no")}</option>
              </select>
            </label>
            <label>
              {t("gym.settings.defaultIncrement")}
              <Input
                type="number"
                value={user.settings?.defaultWeightIncrement ?? 2.5}
                onChange={(event) =>
                  setUser({
                    ...user,
                    settings: {
                      ...user.settings,
                      defaultWeightIncrement: Number(event.target.value),
                    },
                  })
                }
              />
            </label>
          </div>
        </Card>
      </section>

      <Button onClick={handleSave}>{t("gym.settings.save")}</Button>
    </main>
  );
}
