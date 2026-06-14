import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import styles from "./GoalsPage.module.scss";
import { gymRepository } from "../../services/gymRepository";
import { BodyWeightEntry, Goal, NutritionDaySummary, WorkoutSession } from "../../domain/types";
import {
  GoalDraft,
  GoalProgress,
  buildGoalProgress,
  compareGoalProgress,
  createEmptyGoalDraft,
  draftToGoal,
  getGoalRuleLabel,
  getTodayDate,
  goalToDraft,
  validateGoalDraft,
} from "../../domain/goals";
import { SectionHeader } from "../../components/common/SectionHeader";
import { Card } from "../../components/common/Card";
import { Input } from "../../components/common/Input";
import { Button } from "../../components/common/Button";
import { Badge } from "../../components/common/Badge";
import { EmptyState } from "../../components/common/EmptyState";

const NUTRITION_RANGE_START = "2000-01-01";

function badgeVariant(progress: GoalProgress) {
  if (progress.stateLabel === "completed") {
    return "good";
  }
  if (progress.stateLabel === "overdue") {
    return "bad";
  }
  return "neutral";
}

function createGoalId() {
  return `goal-${Date.now()}`;
}

export function GoalsPage() {
  const today = getTodayDate();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutSession[]>([]);
  const [bodyWeight, setBodyWeight] = useState<BodyWeightEntry[]>([]);
  const [nutrition, setNutrition] = useState<NutritionDaySummary[]>([]);
  const [draft, setDraft] = useState<GoalDraft>(() => createEmptyGoalDraft(today));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const refresh = () => {
    Promise.all([
      gymRepository.listGoals(),
      gymRepository.listWorkouts(),
      gymRepository.listBodyWeight(),
      gymRepository.listNutritionRange(NUTRITION_RANGE_START, today),
    ]).then(([goalData, workoutData, bodyData, nutritionData]) => {
      setGoals(goalData);
      setWorkouts(workoutData);
      setBodyWeight(bodyData);
      setNutrition(nutritionData);
    });
  };

  useEffect(() => {
    refresh();
  }, [today]);

  const goalProgress = useMemo(
    () =>
      goals
        .map((goal) =>
          buildGoalProgress(goal, {
            workouts,
            bodyWeight,
            nutrition,
            today,
          })
        )
        .sort(compareGoalProgress),
    [bodyWeight, goals, nutrition, today, workouts]
  );

  const activeGoals = goalProgress.filter((goal) => goal.normalizedStatus === "active");
  const reviewGoals = goalProgress.filter((goal) => goal.normalizedStatus !== "active");

  const resetDraft = () => {
    setDraft(createEmptyGoalDraft(today));
    setEditingId(null);
    setErrors([]);
  };

  const handleSubmit = async () => {
    const validationErrors = validateGoalDraft(draft);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSaving(true);
    setErrors([]);

    try {
      await gymRepository.saveGoal(
        draftToGoal({
          ...draft,
          id: draft.id || createGoalId(),
        })
      );
      resetDraft();
      refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to save goal.";
      setErrors([message]);
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (goal: Goal) => {
    setEditingId(goal.id);
    setDraft(goalToDraft(goal, today));
    setErrors([]);
  };

  const handleStatusChange = async (
    goal: Goal,
    status: NonNullable<Goal["status"]>
  ) => {
    setIsSaving(true);
    setErrors([]);

    try {
      await gymRepository.saveGoal({
        ...goal,
        status,
      });
      if (editingId === goal.id) {
        setDraft((current) => ({ ...current, status }));
      }
      refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to update goal status.";
      setErrors([message]);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className={styles.page}>
      <SectionHeader
        title="Goals"
        subtitle="Create outcome-based targets tied to your training, nutrition, and body metrics."
        actions={
          <Link to="/gym">
            <Button variant="secondary">Back to dashboard</Button>
          </Link>
        }
      />

      <section className={styles.grid}>
        <Card>
          <SectionHeader
            title={editingId ? "Edit goal" : "New goal"}
            subtitle="First iteration supports weekly workouts, protein consistency, and body weight targets."
          />

          <div className={styles.formGrid}>
            <label>
              Goal name
              <Input
                value={draft.label}
                onChange={(event) => setDraft({ ...draft, label: event.target.value })}
                placeholder="Cut to 76.5kg"
              />
            </label>

            <label>
              Deadline
              <Input
                type="date"
                value={draft.deadline}
                onChange={(event) => setDraft({ ...draft, deadline: event.target.value })}
              />
            </label>

            <label>
              Goal type
              <select
                className={styles.control}
                value={draft.goalType}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    goalType: event.target.value as GoalDraft["goalType"],
                  })
                }
              >
                <option value="weekly_workouts">Weekly workouts</option>
                <option value="weekly_protein_days">Protein consistency</option>
                <option value="body_weight">Body weight</option>
              </select>
            </label>

            <label>
              Status
              <select
                className={styles.control}
                value={draft.status}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    status: event.target.value as GoalDraft["status"],
                  })
                }
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </label>

            {draft.goalType === "weekly_workouts" ? (
              <label>
                Workouts per 7 days
                <Input
                  type="number"
                  min={1}
                  value={draft.weeklyWorkoutsTarget}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      weeklyWorkoutsTarget: Number(event.target.value),
                    })
                  }
                />
              </label>
            ) : null}

            {draft.goalType === "weekly_protein_days" ? (
              <>
                <label>
                  Days hitting target
                  <Input
                    type="number"
                    min={1}
                    max={7}
                    value={draft.weeklyProteinDaysTarget}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        weeklyProteinDaysTarget: Number(event.target.value),
                      })
                    }
                  />
                </label>

                <label>
                  Protein target in grams
                  <Input
                    type="number"
                    min={1}
                    value={draft.proteinTarget}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        proteinTarget: Number(event.target.value),
                      })
                    }
                  />
                </label>
              </>
            ) : null}

            {draft.goalType === "body_weight" ? (
              <>
                <label>
                  Direction
                  <select
                    className={styles.control}
                    value={draft.bodyWeightDirection}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        bodyWeightDirection: event.target.value as GoalDraft["bodyWeightDirection"],
                      })
                    }
                  >
                    <option value="at_most">At or below</option>
                    <option value="at_least">At or above</option>
                  </select>
                </label>

                <label>
                  Target weight in kg
                  <Input
                    type="number"
                    min={1}
                    step="0.1"
                    value={draft.bodyWeightTarget}
                    onChange={(event) =>
                      setDraft({
                        ...draft,
                        bodyWeightTarget: Number(event.target.value),
                      })
                    }
                  />
                </label>
              </>
            ) : null}
          </div>

          {errors.length > 0 ? (
            <div className={styles.errorList}>
              {errors.map((error) => (
                <p key={error}>{error}</p>
              ))}
            </div>
          ) : null}

          <div className={styles.actions}>
            <Button onClick={handleSubmit} disabled={isSaving}>
              {editingId ? "Save changes" : "Create goal"}
            </Button>
            {editingId ? (
              <Button variant="ghost" onClick={resetDraft} disabled={isSaving}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Overview" subtitle="Progress is computed from your recorded gym data." />
          <div className={styles.overviewGrid}>
            <div>
              <p className={styles.muted}>Active</p>
              <h3>{activeGoals.length}</h3>
            </div>
            <div>
              <p className={styles.muted}>Completed</p>
              <h3>{goalProgress.filter((goal) => goal.normalizedStatus === "completed").length}</h3>
            </div>
            <div>
              <p className={styles.muted}>Overdue</p>
              <h3>{goalProgress.filter((goal) => goal.isOverdue).length}</h3>
            </div>
          </div>

          <div className={styles.noteBox}>
            <strong>Tracked goal types</strong>
            <p>Weekly workouts uses workout history, protein consistency uses nutrition days, and body weight uses your latest weigh-in.</p>
          </div>
        </Card>
      </section>

      <section className={styles.stack}>
        <SectionHeader title="Active goals" subtitle="Visible targets that should guide your next actions." />
        {activeGoals.length === 0 ? (
          <EmptyState
            title="No active goals yet"
            body="Create a goal to tie your logged data to a concrete outcome."
          />
        ) : (
          activeGoals.map((progress) => (
            <Card key={progress.goal.id}>
              <div className={styles.goalHeader}>
                <div>
                  <h3>{progress.goal.label}</h3>
                  <p className={styles.muted}>{getGoalRuleLabel(progress.rule)}</p>
                </div>
                <Badge variant={badgeVariant(progress)}>
                  {progress.stateLabel === "on_track" ? "On track" : progress.stateLabel}
                </Badge>
              </div>

              <div className={styles.metaRow}>
                <span>{progress.deadlineLabel}</span>
                <span>{progress.headline}</span>
              </div>

              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>

              <div className={styles.goalDetails}>
                <p>{progress.detail}</p>
                <p>{progress.milestone}</p>
              </div>

              <div className={styles.actions}>
                <Button variant="secondary" onClick={() => handleEdit(progress.goal)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  onClick={() =>
                    handleStatusChange(
                      progress.goal,
                      progress.goal.status === "paused" ? "active" : "paused"
                    )
                  }
                  disabled={isSaving}
                >
                  {progress.goal.status === "paused" ? "Resume" : "Pause"}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => handleStatusChange(progress.goal, "completed")}
                  disabled={isSaving}
                >
                  Complete
                </Button>
              </div>
            </Card>
          ))
        )}
      </section>

      <section className={styles.stack}>
        <SectionHeader title="Review" subtitle="Paused and completed goals stay visible for review and reuse." />
        {reviewGoals.length === 0 ? (
          <EmptyState title="Nothing to review" body="Completed and paused goals will appear here." />
        ) : (
          reviewGoals.map((progress) => (
            <Card key={progress.goal.id}>
              <div className={styles.goalHeader}>
                <div>
                  <h3>{progress.goal.label}</h3>
                  <p className={styles.muted}>{getGoalRuleLabel(progress.rule)}</p>
                </div>
                <Badge variant={badgeVariant(progress)}>
                  {progress.stateLabel}
                </Badge>
              </div>

              <div className={styles.metaRow}>
                <span>{progress.deadlineLabel}</span>
                <span>{progress.headline}</span>
              </div>

              <div className={styles.goalDetails}>
                <p>{progress.detail}</p>
                <p>{progress.milestone}</p>
              </div>

              <div className={styles.actions}>
                <Button variant="secondary" onClick={() => handleEdit(progress.goal)}>
                  Edit
                </Button>
                {progress.goal.status === "paused" ? (
                  <Button
                    variant="ghost"
                    onClick={() => handleStatusChange(progress.goal, "active")}
                    disabled={isSaving}
                  >
                    Reopen
                  </Button>
                ) : null}
              </div>
            </Card>
          ))
        )}
      </section>
    </main>
  );
}
