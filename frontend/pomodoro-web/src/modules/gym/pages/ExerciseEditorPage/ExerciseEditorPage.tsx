import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useI18n } from "@/i18n/useI18n";
import styles from "./ExerciseEditorPage.module.scss";
import { Exercise } from "../../domain/types";
import {
  createExerciseId,
  normalizeExercise,
  validateCustomExercise,
} from "../../domain/exercises";
import { gymRepository } from "../../services/gymRepository";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";
import { EmptyState } from "../../components/common/EmptyState";

type ExerciseFormState = {
  name: string;
  primaryMuscles: string;
  secondaryMuscles: string;
  equipment: string;
  category: string;
  difficulty: string;
  cues: string;
  variations: string;
  mediaUrl: string;
};

const emptyFormState: ExerciseFormState = {
  name: "",
  primaryMuscles: "",
  secondaryMuscles: "",
  equipment: "",
  category: "",
  difficulty: "",
  cues: "",
  variations: "",
  mediaUrl: "",
};

function listToCommaSeparated(values: string[]) {
  return values.join(", ");
}

function listToMultiline(values: string[]) {
  return values.join("\n");
}

function parseCommaSeparatedList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseMultilineList(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function toFormState(exercise: Exercise): ExerciseFormState {
  return {
    name: exercise.name,
    primaryMuscles: listToCommaSeparated(exercise.primaryMuscles),
    secondaryMuscles: listToCommaSeparated(exercise.secondaryMuscles),
    equipment: exercise.equipment,
    category: exercise.category,
    difficulty: exercise.difficulty,
    cues: listToMultiline(exercise.cues),
    variations: listToCommaSeparated(exercise.variations),
    mediaUrl: exercise.mediaUrl ?? "",
  };
}

function toExercise(form: ExerciseFormState, existingExercise?: Exercise): Exercise {
  return normalizeExercise({
    id: existingExercise?.id ?? createExerciseId(),
    name: form.name,
    primaryMuscles: parseCommaSeparatedList(form.primaryMuscles),
    secondaryMuscles: parseCommaSeparatedList(form.secondaryMuscles),
    equipment: form.equipment,
    category: form.category,
    difficulty: form.difficulty,
    cues: parseMultilineList(form.cues),
    mediaUrl: form.mediaUrl.trim() || undefined,
    variations: parseCommaSeparatedList(form.variations),
    isCustom: true,
    createdAt: existingExercise?.createdAt ?? new Date().toISOString(),
  });
}

export function ExerciseEditorPage() {
  const navigate = useNavigate();
  const { exerciseId } = useParams();
  const { t } = useI18n();
  const [form, setForm] = useState<ExerciseFormState>(emptyFormState);
  const [existingExercise, setExistingExercise] = useState<Exercise | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isEditing = Boolean(exerciseId);

  useEffect(() => {
    let isActive = true;

    if (!exerciseId) {
      setExistingExercise(null);
      setForm(emptyFormState);
      setIsLoaded(true);
      return;
    }

    setIsLoaded(false);
    gymRepository
      .getExercise(exerciseId)
      .then((exercise) => {
        if (!isActive) {
          return;
        }
        setExistingExercise(exercise ?? null);
        setForm(exercise ? toFormState(exercise) : emptyFormState);
        setIsLoaded(true);
      })
      .catch((error) => {
        if (!isActive) {
          return;
        }
        setErrorMessage(error instanceof Error ? error.message : t("gym.exercise.loadError"));
        setIsLoaded(true);
      });

    return () => {
      isActive = false;
    };
  }, [exerciseId, t]);

  const validationErrors = useMemo(() => {
    return validateCustomExercise(toExercise(form, existingExercise ?? undefined));
  }, [existingExercise, form]);

  const isBuiltInExercise = isEditing && existingExercise != null && !existingExercise.isCustom;
  const isMissingExercise = isEditing && isLoaded && existingExercise == null;

  function updateField(field: keyof ExerciseFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrorMessage("");
  }

  async function handleSave() {
    const exercise = toExercise(form, existingExercise ?? undefined);
    const errors = validateCustomExercise(exercise);

    if (errors.length > 0) {
      setErrorMessage(errors[0]);
      return;
    }

    setIsSaving(true);
    setErrorMessage("");

    try {
      await gymRepository.saveExercise(exercise);
      navigate(`/gym/exercises/${exercise.id}`);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t("gym.exercise.saveError"));
    } finally {
      setIsSaving(false);
    }
  }

  if (!isLoaded) {
    return (
      <main className={styles.page}>
        <SectionHeader title={t("gym.exercise.loading")} />
      </main>
    );
  }

  if (isMissingExercise) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.exercise.editor.editTitle")}
          subtitle={t("gym.exercise.notFound")}
          actions={
            <Link to="/gym/exercises">
              <Button variant="secondary">{t("gym.exercise.backToLibrary")}</Button>
            </Link>
          }
        />
      </main>
    );
  }

  if (isBuiltInExercise) {
    return (
      <main className={styles.page}>
        <SectionHeader
          title={t("gym.exercise.editor.editTitle")}
          subtitle={t("gym.exercise.editor.builtInLocked")}
          actions={
            <Link to={`/gym/exercises/${existingExercise.id}`}>
              <Button variant="secondary">{t("gym.exercise.backToLibrary")}</Button>
            </Link>
          }
        />
        <Card>
          <EmptyState
            title={t("gym.exercise.editor.builtInLocked")}
            body={t("gym.exercise.editor.builtInLockedBody")}
          />
        </Card>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <SectionHeader
        title={isEditing ? t("gym.exercise.editor.editTitle") : t("gym.exercise.editor.createTitle")}
        subtitle={
          isEditing
            ? t("gym.exercise.editor.editSubtitle")
            : t("gym.exercise.editor.createSubtitle")
        }
        actions={
          <Link to={isEditing ? `/gym/exercises/${existingExercise?.id}` : "/gym/exercises"}>
            <Button variant="secondary">{t("gym.exercise.backToLibrary")}</Button>
          </Link>
        }
      />

      <Card>
        <div className={styles.formGrid}>
          <label>
            <span>{t("gym.exercise.editor.name")}</span>
            <Input
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              placeholder={t("gym.exercise.editor.namePlaceholder")}
            />
          </label>

          <label>
            <span>{t("gym.exercise.editor.equipment")}</span>
            <Input
              value={form.equipment}
              onChange={(event) => updateField("equipment", event.target.value)}
              placeholder={t("gym.exercise.editor.equipmentPlaceholder")}
            />
          </label>

          <label>
            <span>{t("gym.exercise.editor.category")}</span>
            <Input
              value={form.category}
              onChange={(event) => updateField("category", event.target.value)}
              placeholder={t("gym.exercise.editor.categoryPlaceholder")}
            />
          </label>

          <label>
            <span>{t("gym.exercise.editor.difficulty")}</span>
            <Input
              value={form.difficulty}
              onChange={(event) => updateField("difficulty", event.target.value)}
              placeholder={t("gym.exercise.editor.difficultyPlaceholder")}
            />
          </label>

          <label className={styles.fullWidth}>
            <span>{t("gym.exercise.editor.primaryMuscles")}</span>
            <Input
              value={form.primaryMuscles}
              onChange={(event) => updateField("primaryMuscles", event.target.value)}
              placeholder={t("gym.exercise.editor.listPlaceholder")}
            />
          </label>

          <label className={styles.fullWidth}>
            <span>{t("gym.exercise.editor.secondaryMuscles")}</span>
            <Input
              value={form.secondaryMuscles}
              onChange={(event) => updateField("secondaryMuscles", event.target.value)}
              placeholder={t("gym.exercise.editor.listPlaceholder")}
            />
          </label>

          <label className={styles.fullWidth}>
            <span>{t("gym.exercise.editor.cues")}</span>
            <textarea
              value={form.cues}
              onChange={(event) => updateField("cues", event.target.value)}
              placeholder={t("gym.exercise.editor.cuesPlaceholder")}
              rows={5}
            />
          </label>

          <label className={styles.fullWidth}>
            <span>{t("gym.exercise.editor.variations")}</span>
            <Input
              value={form.variations}
              onChange={(event) => updateField("variations", event.target.value)}
              placeholder={t("gym.exercise.editor.listPlaceholder")}
            />
          </label>

          <label className={styles.fullWidth}>
            <span>{t("gym.exercise.editor.mediaUrl")}</span>
            <Input
              value={form.mediaUrl}
              onChange={(event) => updateField("mediaUrl", event.target.value)}
              placeholder="https://"
            />
          </label>
        </div>

        {errorMessage ? <p className={styles.errorMessage}>{errorMessage}</p> : null}

        {validationErrors.length > 0 ? (
          <p className={styles.hint}>
            {t("gym.exercise.editor.validationHint", { count: validationErrors.length })}
          </p>
        ) : null}

        <div className={styles.actions}>
          <Button onClick={handleSave} disabled={isSaving}>
            {isEditing ? t("gym.exercise.editor.saveChanges") : t("gym.exercise.editor.create")}
          </Button>
        </div>
      </Card>
    </main>
  );
}
