import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./ExerciseLibraryPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { Exercise } from "../../domain/types";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Badge } from "../../components/common/Badge";
import { Button } from "../../components/common/Button";

export function ExerciseLibraryPage() {
  const { t, translateValue } = useI18n();
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [search, setSearch] = useState("");
  const [equipment, setEquipment] = useState("");
  const [category, setCategory] = useState("");
  const [muscle, setMuscle] = useState("");

  useEffect(() => {
    gymRepository.listExercises().then(setExercises);
  }, []);

  const filterOptions = useMemo(() => {
    return {
      equipment: Array.from(new Set(exercises.map((item) => item.equipment))),
      category: Array.from(new Set(exercises.map((item) => item.category))),
      muscle: Array.from(
        new Set(exercises.flatMap((item) => item.primaryMuscles))
      ),
    };
  }, [exercises]);

  const filtered = exercises.filter((exercise) => {
    const matchesSearch = exercise.name
      .toLowerCase()
      .includes(search.toLowerCase());
    const matchesEquipment = equipment ? exercise.equipment === equipment : true;
    const matchesCategory = category ? exercise.category === category : true;
    const matchesMuscle = muscle
      ? exercise.primaryMuscles.includes(muscle)
      : true;
    return matchesSearch && matchesEquipment && matchesCategory && matchesMuscle;
  });

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.library.title")}
        subtitle={t("gym.library.subtitle")}
        actions={
          <Link to="/gym/exercises/new">
            <Button>{t("gym.library.create")}</Button>
          </Link>
        }
      />

      <Card>
        <div className={styles.filters}>
          <Input
            placeholder={t("gym.library.search")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            value={equipment}
            onChange={(event) => setEquipment(event.target.value)}
          >
            <option value="">{t("gym.library.allEquipment")}</option>
            {filterOptions.equipment.map((option) => (
              <option key={option} value={option}>
                {translateValue("equipment", option)}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">{t("gym.library.allCategories")}</option>
            {filterOptions.category.map((option) => (
              <option key={option} value={option}>
                {translateValue("category", option)}
              </option>
            ))}
          </select>
          <select value={muscle} onChange={(event) => setMuscle(event.target.value)}>
            <option value="">{t("gym.library.allMuscles")}</option>
            {filterOptions.muscle.map((option) => (
              <option key={option} value={option}>
                {translateValue("muscle", option)}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <section className={styles.list}>
        {filtered.map((exercise) => (
          <Link
            key={exercise.id}
            to={`/gym/exercises/${exercise.id}`}
            className={styles.exerciseCard}
          >
            <Card>
              <h3>{translateValue("exercise", exercise.name)}</h3>
              <p className={styles.muted}>
                {translateValue("category", exercise.category)} ·{" "}
                {translateValue("equipment", exercise.equipment)}
              </p>
              <div className={styles.pills}>
                <Badge variant={exercise.isCustom ? "good" : "neutral"}>
                  {exercise.isCustom ? t("gym.exercise.custom") : t("gym.exercise.builtIn")}
                </Badge>
                {exercise.primaryMuscles.map((muscleItem) => (
                  <Badge key={muscleItem}>{translateValue("muscle", muscleItem)}</Badge>
                ))}
              </div>
            </Card>
          </Link>
        ))}
      </section>
    </main>
  );
}
