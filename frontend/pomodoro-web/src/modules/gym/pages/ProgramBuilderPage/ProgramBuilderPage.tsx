import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DisclosureSection } from "@/components/disclosure/DisclosureSection";
import { useI18n } from "@/i18n/useI18n";
import styles from "./ProgramBuilderPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import {
  countProgramExercises,
  createEmptyDay,
  createEmptyExercise,
  createEmptyProgram,
  createEmptyWeek,
  isProgramDayPlayable,
  normalizeProgram,
} from "../../domain/programs";
import { Exercise, ProgramTemplate } from "../../domain/types";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Button } from "../../components/common/Button";
import { Input } from "../../components/common/Input";

function moveItem<T>(list: T[], index: number, direction: -1 | 1) {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= list.length) {
    return list;
  }

  const next = [...list];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

function countProgramIssues(program: ProgramTemplate, exercises: Map<string, Exercise>) {
  const summary = {
    blankName: program.name.trim().length === 0 ? 1 : 0,
    missingExercise: 0,
    unknownExercise: 0,
    missingPrescription: 0,
  };

  for (const week of program.weeks) {
    for (const day of week.days) {
      for (const exercise of day.exercises) {
        if (!exercise.exerciseId.trim()) {
          summary.missingExercise += 1;
          continue;
        }

        if (!exercises.has(exercise.exerciseId)) {
          summary.unknownExercise += 1;
        }

        if (!exercise.reps.trim() || !exercise.rest.trim() || exercise.sets <= 0) {
          summary.missingPrescription += 1;
        }
      }
    }
  }

  return summary;
}

export function ProgramBuilderPage() {
  const { t, translateValue } = useI18n();
  const [programs, setPrograms] = useState<ProgramTemplate[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [dirtyProgramIds, setDirtyProgramIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const exerciseLookup = useMemo(
    () => new Map(exercises.map((exercise) => [exercise.id, exercise])),
    [exercises]
  );

  const selectedProgram = useMemo(
    () => programs.find((program) => program.id === selectedProgramId) ?? null,
    [programs, selectedProgramId]
  );

  const selectedIssues = useMemo(() => {
    if (!selectedProgram) {
      return null;
    }

    return countProgramIssues(selectedProgram, exerciseLookup);
  }, [exerciseLookup, selectedProgram]);

  const selectedIssueCount = useMemo(() => {
    if (!selectedIssues) {
      return 0;
    }

    return (
      selectedIssues.blankName +
      selectedIssues.missingExercise +
      selectedIssues.unknownExercise +
      selectedIssues.missingPrescription
    );
  }, [selectedIssues]);

  const refreshPrograms = async (preferredId?: string) => {
    const loadedPrograms = (await gymRepository.listPrograms()).map((program) =>
      normalizeProgram(program)
    );

    setPrograms(loadedPrograms);
    setSelectedProgramId((currentId) => {
      const targetId = preferredId ?? currentId;
      if (targetId && loadedPrograms.some((program) => program.id === targetId)) {
        return targetId;
      }
      return loadedPrograms[0]?.id ?? null;
    });

    return loadedPrograms;
  };

  useEffect(() => {
    Promise.all([refreshPrograms(), gymRepository.listExercises()]).then(([, loadedExercises]) => {
      setExercises(loadedExercises);
    });
  }, []);

  const markDirty = (programId: string) => {
    setDirtyProgramIds((current) =>
      current.includes(programId) ? current : [...current, programId]
    );
  };

  const clearDirty = (programId: string) => {
    setDirtyProgramIds((current) => current.filter((item) => item !== programId));
  };

  const updateSelectedProgram = (updater: (program: ProgramTemplate) => ProgramTemplate) => {
    if (!selectedProgramId) {
      return;
    }

    setPrograms((current) =>
      current.map((program) =>
        program.id === selectedProgramId ? normalizeProgram(updater(program)) : program
      )
    );
    markDirty(selectedProgramId);
    setStatusMessage("");
  };

  const handleCreate = () => {
    const nextProgram = createEmptyProgram(t("gym.programs.newProgramName"));
    setPrograms((current) => [nextProgram, ...current]);
    setSelectedProgramId(nextProgram.id);
    markDirty(nextProgram.id);
    setStatusMessage("");
  };

  const handleDuplicate = async (id: string) => {
    const knownIds = new Set(programs.map((program) => program.id));
    await gymRepository.duplicateProgram(id);
    const refreshedPrograms = await refreshPrograms();
    const duplicatedProgram =
      refreshedPrograms.find((program) => !knownIds.has(program.id)) ??
      refreshedPrograms.find((program) => program.name.endsWith("(Copy)"));

    if (duplicatedProgram) {
      setSelectedProgramId(duplicatedProgram.id);
    }

    setStatusMessage(t("gym.programs.duplicated"));
  };

  const handleSave = async () => {
    if (!selectedProgram) {
      return;
    }

    setIsSaving(true);
    try {
      const normalizedProgram = normalizeProgram(selectedProgram);
      await gymRepository.saveProgram(normalizedProgram);
      setPrograms((current) =>
        current.map((program) =>
          program.id === normalizedProgram.id ? normalizedProgram : program
        )
      );
      clearDirty(selectedProgram.id);
      setStatusMessage(t("gym.programs.saved"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!selectedProgramId) {
      return;
    }

    const stored = await gymRepository.getProgram(selectedProgramId);
    if (!stored) {
      setPrograms((current) => current.filter((program) => program.id !== selectedProgramId));
      clearDirty(selectedProgramId);
      setSelectedProgramId((current) => {
        if (current !== selectedProgramId) {
          return current;
        }

        const nextProgram = programs.find((program) => program.id !== selectedProgramId);
        return nextProgram?.id ?? null;
      });
      setStatusMessage(t("gym.programs.resetDone"));
      return;
    }

    setPrograms((current) =>
      current.map((program) =>
        program.id === selectedProgramId ? normalizeProgram(stored) : program
      )
    );
    clearDirty(selectedProgramId);
    setStatusMessage(t("gym.programs.resetDone"));
  };

  const handleDelete = async () => {
    if (!selectedProgramId) {
      return;
    }

    await gymRepository.deleteProgram(selectedProgramId);
    clearDirty(selectedProgramId);
    await refreshPrograms();
    setStatusMessage(t("gym.programs.deleted"));
  };

  const isSelectedDirty =
    selectedProgramId !== null && dirtyProgramIds.includes(selectedProgramId);

  return (
    <main className={styles.page}>
      <SectionHeader
        title={t("gym.programs.title")}
        subtitle={t("gym.programs.subtitle")}
        actions={<Button onClick={handleCreate}>{t("gym.programs.create")}</Button>}
      />

      <section className={styles.layout}>
        <Card>
          <div className={styles.sidebarHeader}>
            <h3>{t("gym.programs.title")}</h3>
            <p className={styles.muted}>{t("gym.programs.totalPrograms", { count: programs.length })}</p>
          </div>

          <div className={styles.programList}>
            {programs.map((program) => {
              const isSelected = program.id === selectedProgramId;
              const isDirty = dirtyProgramIds.includes(program.id);
              const playableDays = program.weeks.reduce(
                (total, week) =>
                  total + week.days.filter((day) => isProgramDayPlayable(day)).length,
                0
              );

              return (
                <button
                  key={program.id}
                  type="button"
                  className={`${styles.programListItem} ${isSelected ? styles.programListItemActive : ""}`}
                  onClick={() => setSelectedProgramId(program.id)}
                >
                  <div className={styles.programListTitle}>
                    <strong>
                      {translateValue("program", program.name) || t("gym.programs.newProgramName")}
                    </strong>
                    <span
                      className={`${styles.statusPill} ${
                        program.status === "archived" ? styles.statusArchived : styles.statusActive
                      }`}
                    >
                      {program.status === "archived"
                        ? t("gym.programs.archived")
                        : t("gym.programs.active")}
                    </span>
                  </div>
                  <p className={styles.muted}>
                    {t("gym.programs.weeks", { count: program.weeks.length })} ·{" "}
                    {t("gym.programs.playableDays", { count: playableDays })} ·{" "}
                    {t("gym.dashboard.exercisesCount", {
                      count: countProgramExercises(program),
                    })}
                  </p>
                  {isDirty ? <span className={styles.unsaved}>{t("gym.programs.unsaved")}</span> : null}
                </button>
              );
            })}
          </div>

          {programs.length === 0 ? <p className={styles.muted}>{t("gym.programs.empty")}</p> : null}
        </Card>

        {selectedProgram ? (
          <div className={styles.editorStack}>
            <Card>
              <div className={styles.cardHeader}>
                <div className={styles.titleBlock}>
                  <h3>{translateValue("program", selectedProgram.name) || t("gym.programs.newProgramName")}</h3>
                  <p className={styles.muted}>{t("gym.programs.structure")}</p>
                </div>

                <div className={styles.actionsWrap}>
                  <Button onClick={handleSave} disabled={isSaving || !isSelectedDirty}>
                    {t("gym.programs.save")}
                  </Button>
                </div>
              </div>

              <div className={styles.formGrid}>
                <label>
                  <span>{t("gym.programs.name")}</span>
                  <Input
                    value={selectedProgram.name}
                    placeholder={t("gym.programs.namePlaceholder")}
                    onChange={(event) =>
                      updateSelectedProgram((program) => ({
                        ...program,
                        name: event.target.value,
                      }))
                    }
                  />
                </label>
              </div>

              <div className={styles.secondaryStack}>
                <DisclosureSection
                  title={t("gym.programs.manage")}
                  hint={t("gym.programs.manageHint")}
                  contentClassName={styles.secondaryDisclosureContent}
                >
                  <div className={styles.actionsWrap}>
                    <Button variant="secondary" onClick={() => handleDuplicate(selectedProgram.id)}>
                      {t("gym.programs.duplicate")}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        updateSelectedProgram((program) => ({
                          ...program,
                          status: program.status === "archived" ? "active" : "archived",
                        }))
                      }
                    >
                      {selectedProgram.status === "archived"
                        ? t("gym.programs.restore")
                        : t("gym.programs.archive")}
                    </Button>
                    <Button variant="secondary" onClick={handleReset}>
                      {t("gym.programs.reset")}
                    </Button>
                    <Button variant="secondary" onClick={handleDelete}>
                      {t("gym.programs.delete")}
                    </Button>
                  </div>
                </DisclosureSection>

                <DisclosureSection
                  key={`${selectedProgram.id}-${selectedIssueCount}-${statusMessage}`}
                  title={t("gym.programs.validation")}
                  hint={
                    selectedIssueCount > 0
                      ? t("gym.programs.issuesSummary", { count: selectedIssueCount })
                      : t("gym.programs.ready")
                  }
                  defaultOpen={selectedIssueCount > 0 || statusMessage.length > 0}
                  summaryAside={
                    statusMessage ? <span className={styles.statusBadge}>{statusMessage}</span> : null
                  }
                  contentClassName={styles.secondaryDisclosureContent}
                >
                  <div className={styles.validationCard}>
                    <p className={styles.muted}>{t("gym.programs.validationHint")}</p>

                    <div className={styles.issueList}>
                      {selectedIssues?.blankName ? (
                        <span>{t("gym.programs.issueBlankName")}</span>
                      ) : null}
                      {selectedIssues?.missingExercise ? (
                        <span>
                          {t("gym.programs.issueMissingExercise", {
                            count: selectedIssues.missingExercise,
                          })}
                        </span>
                      ) : null}
                      {selectedIssues?.unknownExercise ? (
                        <span>
                          {t("gym.programs.issueUnknownExercise", {
                            count: selectedIssues.unknownExercise,
                          })}
                        </span>
                      ) : null}
                      {selectedIssues?.missingPrescription ? (
                        <span>
                          {t("gym.programs.issueMissingPrescription", {
                            count: selectedIssues.missingPrescription,
                          })}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </DisclosureSection>
              </div>
            </Card>

            {selectedProgram.weeks.map((week, weekIndex) => (
              <Card key={week.weekNumber}>
                <div className={styles.cardHeader}>
                  <div className={styles.titleBlock}>
                    <h3>{t("gym.programs.week", { number: week.weekNumber })}</h3>
                    <p className={styles.muted}>
                      {t("gym.programs.days", { count: week.days.length })}
                    </p>
                  </div>

                  <div className={styles.actionsWrap}>
                    <Button
                      variant="ghost"
                      disabled={weekIndex === 0}
                      onClick={() =>
                        updateSelectedProgram((program) => ({
                          ...program,
                          weeks: moveItem(program.weeks, weekIndex, -1),
                        }))
                      }
                    >
                      {t("gym.programs.moveUp")}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={weekIndex === selectedProgram.weeks.length - 1}
                      onClick={() =>
                        updateSelectedProgram((program) => ({
                          ...program,
                          weeks: moveItem(program.weeks, weekIndex, 1),
                        }))
                      }
                    >
                      {t("gym.programs.moveDown")}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={selectedProgram.weeks.length === 1}
                      onClick={() =>
                        updateSelectedProgram((program) => ({
                          ...program,
                          weeks: program.weeks.filter((_, index) => index !== weekIndex),
                        }))
                      }
                    >
                      {t("gym.programs.removeWeek")}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() =>
                        updateSelectedProgram((program) => ({
                          ...program,
                          weeks: [
                            ...program.weeks,
                            createEmptyWeek(program.weeks.length + 1),
                          ],
                        }))
                      }
                    >
                      {t("gym.programs.addWeek")}
                    </Button>
                  </div>
                </div>

                <div className={styles.weekBlock}>
                  {week.days.map((day, dayIndex) => (
                    <div key={day.id} className={styles.dayCard}>
                      <div className={styles.cardHeader}>
                        <div className={styles.dayHeader}>
                          <Input
                            value={day.name}
                            onChange={(event) =>
                              updateSelectedProgram((program) => ({
                                ...program,
                                weeks: program.weeks.map((item, itemIndex) =>
                                  itemIndex === weekIndex
                                    ? {
                                        ...item,
                                        days: item.days.map((programDay, programDayIndex) =>
                                          programDayIndex === dayIndex
                                            ? { ...programDay, name: event.target.value }
                                            : programDay
                                        ),
                                      }
                                    : item
                                ),
                              }))
                            }
                          />
                          <p className={styles.muted}>
                            {t("gym.dashboard.exercisesCount", { count: day.exercises.length })}
                          </p>
                        </div>

                        <div className={styles.actionsWrap}>
                          {isProgramDayPlayable(day) && selectedProgram.status !== "archived" ? (
                            <Link to={`/gym/workout/start/${day.id}`}>
                              <Button variant="secondary">{t("gym.programs.startWorkout")}</Button>
                            </Link>
                          ) : (
                            <Button disabled variant="secondary">
                              {t("gym.programs.incompleteDay")}
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            disabled={dayIndex === 0}
                            onClick={() =>
                              updateSelectedProgram((program) => ({
                                ...program,
                                weeks: program.weeks.map((item, itemIndex) =>
                                  itemIndex === weekIndex
                                    ? { ...item, days: moveItem(item.days, dayIndex, -1) }
                                    : item
                                ),
                              }))
                            }
                          >
                            {t("gym.programs.moveUp")}
                          </Button>
                          <Button
                            variant="ghost"
                            disabled={dayIndex === week.days.length - 1}
                            onClick={() =>
                              updateSelectedProgram((program) => ({
                                ...program,
                                weeks: program.weeks.map((item, itemIndex) =>
                                  itemIndex === weekIndex
                                    ? { ...item, days: moveItem(item.days, dayIndex, 1) }
                                    : item
                                ),
                              }))
                            }
                          >
                            {t("gym.programs.moveDown")}
                          </Button>
                          <Button
                            variant="ghost"
                            disabled={week.days.length === 1}
                            onClick={() =>
                              updateSelectedProgram((program) => ({
                                ...program,
                                weeks: program.weeks.map((item, itemIndex) =>
                                  itemIndex === weekIndex
                                    ? {
                                        ...item,
                                        days: item.days.filter((_, index) => index !== dayIndex),
                                      }
                                    : item
                                ),
                              }))
                            }
                          >
                            {t("gym.programs.removeDay")}
                          </Button>
                        </div>
                      </div>

                      <div className={styles.exerciseList}>
                        {day.exercises.map((exercise, exerciseIndex) => (
                          <div
                            key={`${day.id}-${exercise.exerciseId || "exercise"}-${exerciseIndex}`}
                            className={styles.exerciseCard}
                          >
                            <div className={styles.exerciseHeader}>
                              <strong>{t("gym.programs.exercise")}</strong>

                              <div className={styles.actionsWrap}>
                                <Button
                                  variant="ghost"
                                  disabled={exerciseIndex === 0}
                                  onClick={() =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: moveItem(
                                                        programDay.exercises,
                                                        exerciseIndex,
                                                        -1
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                >
                                  {t("gym.programs.moveUp")}
                                </Button>
                                <Button
                                  variant="ghost"
                                  disabled={exerciseIndex === day.exercises.length - 1}
                                  onClick={() =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: moveItem(
                                                        programDay.exercises,
                                                        exerciseIndex,
                                                        1
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                >
                                  {t("gym.programs.moveDown")}
                                </Button>
                                <Button
                                  variant="ghost"
                                  disabled={day.exercises.length === 1}
                                  onClick={() =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.filter(
                                                        (_, index) => index !== exerciseIndex
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                >
                                  {t("gym.programs.removeExercise")}
                                </Button>
                              </div>
                            </div>

                            <div className={styles.exerciseGrid}>
                              <label className={styles.field}>
                                <span>{t("gym.programs.exercise")}</span>
                                <select
                                  value={exercise.exerciseId}
                                  onChange={(event) =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.map(
                                                        (programExercise, programExerciseIndex) =>
                                                          programExerciseIndex === exerciseIndex
                                                            ? {
                                                                ...programExercise,
                                                                exerciseId: event.target.value,
                                                              }
                                                            : programExercise
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                >
                                  <option value="">{t("gym.programs.selectExercise")}</option>
                                  {exercises.map((option) => (
                                    <option key={option.id} value={option.id}>
                                      {translateValue("exercise", option.name)}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label className={styles.field}>
                                <span>{t("gym.programs.sets")}</span>
                                <Input
                                  type="number"
                                  min={1}
                                  value={exercise.sets}
                                  onChange={(event) =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.map(
                                                        (programExercise, programExerciseIndex) =>
                                                          programExerciseIndex === exerciseIndex
                                                            ? {
                                                                ...programExercise,
                                                                sets: Math.max(
                                                                  1,
                                                                  Number(event.target.value) || 1
                                                                ),
                                                              }
                                                            : programExercise
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                              </label>

                              <label className={styles.field}>
                                <span>{t("gym.programs.reps")}</span>
                                <Input
                                  value={exercise.reps}
                                  onChange={(event) =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.map(
                                                        (programExercise, programExerciseIndex) =>
                                                          programExerciseIndex === exerciseIndex
                                                            ? {
                                                                ...programExercise,
                                                                reps: event.target.value,
                                                              }
                                                            : programExercise
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                              </label>

                              <label className={styles.field}>
                                <span>{t("gym.programs.rest")}</span>
                                <Input
                                  value={exercise.rest}
                                  onChange={(event) =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.map(
                                                        (programExercise, programExerciseIndex) =>
                                                          programExerciseIndex === exerciseIndex
                                                            ? {
                                                                ...programExercise,
                                                                rest: event.target.value,
                                                              }
                                                            : programExercise
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                              </label>

                              <label className={styles.field}>
                                <span>{t("gym.programs.rpe")}</span>
                                <Input
                                  value={exercise.rpe ?? ""}
                                  onChange={(event) =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.map(
                                                        (programExercise, programExerciseIndex) =>
                                                          programExerciseIndex === exerciseIndex
                                                            ? {
                                                                ...programExercise,
                                                                rpe: event.target.value,
                                                              }
                                                            : programExercise
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                              </label>

                              <label className={styles.field}>
                                <span>{t("gym.programs.tempo")}</span>
                                <Input
                                  value={exercise.tempo ?? ""}
                                  onChange={(event) =>
                                    updateSelectedProgram((program) => ({
                                      ...program,
                                      weeks: program.weeks.map((item, itemIndex) =>
                                        itemIndex === weekIndex
                                          ? {
                                              ...item,
                                              days: item.days.map((programDay, programDayIndex) =>
                                                programDayIndex === dayIndex
                                                  ? {
                                                      ...programDay,
                                                      exercises: programDay.exercises.map(
                                                        (programExercise, programExerciseIndex) =>
                                                          programExerciseIndex === exerciseIndex
                                                            ? {
                                                                ...programExercise,
                                                                tempo: event.target.value,
                                                              }
                                                            : programExercise
                                                      ),
                                                    }
                                                  : programDay
                                              ),
                                            }
                                          : item
                                      ),
                                    }))
                                  }
                                />
                              </label>
                            </div>

                            <label className={styles.field}>
                              <span>{t("gym.programs.warmup")}</span>
                              <textarea
                                value={exercise.warmup ?? ""}
                                onChange={(event) =>
                                  updateSelectedProgram((program) => ({
                                    ...program,
                                    weeks: program.weeks.map((item, itemIndex) =>
                                      itemIndex === weekIndex
                                        ? {
                                            ...item,
                                            days: item.days.map((programDay, programDayIndex) =>
                                              programDayIndex === dayIndex
                                                ? {
                                                    ...programDay,
                                                    exercises: programDay.exercises.map(
                                                      (programExercise, programExerciseIndex) =>
                                                        programExerciseIndex === exerciseIndex
                                                          ? {
                                                              ...programExercise,
                                                              warmup: event.target.value,
                                                            }
                                                          : programExercise
                                                    ),
                                                  }
                                                : programDay
                                            ),
                                          }
                                        : item
                                    ),
                                  }))
                                }
                              />
                            </label>
                          </div>
                        ))}
                      </div>

                      <div className={styles.dayFooter}>
                        <Button
                          variant="secondary"
                          onClick={() =>
                            updateSelectedProgram((program) => ({
                              ...program,
                              weeks: program.weeks.map((item, itemIndex) =>
                                itemIndex === weekIndex
                                  ? {
                                      ...item,
                                      days: item.days.map((programDay, programDayIndex) =>
                                        programDayIndex === dayIndex
                                          ? {
                                              ...programDay,
                                              exercises: [
                                                ...programDay.exercises,
                                                createEmptyExercise(),
                                              ],
                                            }
                                          : programDay
                                      ),
                                    }
                                  : item
                              ),
                            }))
                          }
                        >
                          {t("gym.programs.addExercise")}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  variant="secondary"
                  onClick={() =>
                    updateSelectedProgram((program) => ({
                      ...program,
                      weeks: program.weeks.map((item, itemIndex) =>
                        itemIndex === weekIndex
                          ? {
                              ...item,
                              days: [
                                ...item.days,
                                createEmptyDay(week.weekNumber, item.days.length + 1),
                              ],
                            }
                          : item
                      ),
                    }))
                  }
                >
                  {t("gym.programs.addDay")}
                </Button>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <p className={styles.muted}>{t("gym.programs.empty")}</p>
          </Card>
        )}
      </section>
    </main>
  );
}
