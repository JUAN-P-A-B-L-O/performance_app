package com.juan.performanceApp.gym.domain.model;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public record GymSnapshot(
        UserProfile user,
        List<Exercise> exercises,
        List<ProgramTemplate> programs,
        List<WorkoutSession> workouts,
        List<BodyWeightEntry> bodyWeight,
        List<MeasurementEntry> measurements,
        List<NutritionDaySummary> nutrition,
        List<MealTemplate> mealTemplates,
        List<RecoveryEntry> recovery,
        List<Goal> goals
) {
    public GymSnapshot {
        user = Objects.requireNonNull(user, "user");
        exercises = copyList(exercises);
        programs = copyList(programs);
        workouts = copyList(workouts);
        bodyWeight = copyList(bodyWeight);
        measurements = copyList(measurements);
        nutrition = copyList(nutrition);
        mealTemplates = copyList(mealTemplates);
        recovery = copyList(recovery);
        goals = copyList(goals);
    }

    private static <T> List<T> copyList(List<T> source) {
        return source == null ? List.of() : List.copyOf(source);
    }

    public GymSnapshot withUser(UserProfile updatedUser) {
        return new GymSnapshot(
                Objects.requireNonNull(updatedUser, "updatedUser"),
                exercises,
                programs,
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withExercise(Exercise exercise) {
        return new GymSnapshot(
                user,
                upsertById(exercises, exercise),
                programs,
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withProgram(ProgramTemplate program) {
        return new GymSnapshot(
                user,
                exercises,
                upsertById(programs, program),
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot duplicatedProgram(String programId) {
        ProgramTemplate existing = programs.stream()
                .filter(program -> program.id().equals(programId))
                .findFirst()
                .orElse(null);

        if (existing == null) {
            return this;
        }

        ProgramTemplate duplicate = new ProgramTemplate(
                "program-" + System.currentTimeMillis(),
                existing.name() + " (Copy)",
                existing.weeks()
        );

        List<ProgramTemplate> updatedPrograms = new ArrayList<>(programs);
        updatedPrograms.add(duplicate);

        return new GymSnapshot(
                user,
                exercises,
                updatedPrograms,
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withWorkout(WorkoutSession workout) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                upsertById(workouts, workout),
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withoutWorkout(String workoutId) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                removeById(workouts, workoutId),
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withBodyWeightEntry(BodyWeightEntry entry) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                upsertById(bodyWeight, entry),
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withoutBodyWeightEntry(String entryId) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                removeById(bodyWeight, entryId),
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withMeasurementEntry(MeasurementEntry entry) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                bodyWeight,
                upsertById(measurements, entry),
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withoutMeasurementEntry(String entryId) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                bodyWeight,
                removeById(measurements, entryId),
                nutrition,
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withNutritionDay(NutritionDaySummary day) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                bodyWeight,
                measurements,
                upsertById(nutrition, day),
                mealTemplates,
                recovery,
                goals
        );
    }

    public GymSnapshot withMealTemplates(List<MealTemplate> templates) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                copyList(templates),
                recovery,
                goals
        );
    }

    public GymSnapshot withRecoveryEntry(RecoveryEntry entry) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                upsertById(recovery, entry),
                goals
        );
    }

    public GymSnapshot withGoal(Goal goal) {
        return new GymSnapshot(
                user,
                exercises,
                programs,
                workouts,
                bodyWeight,
                measurements,
                nutrition,
                mealTemplates,
                recovery,
                upsertById(goals, goal)
        );
    }

    private static <T extends HasStringId> List<T> upsertById(List<T> source, T item) {
        List<T> updated = new ArrayList<>(source);
        int existingIndex = -1;

        for (int index = 0; index < updated.size(); index++) {
            if (updated.get(index).id().equals(item.id())) {
                existingIndex = index;
                break;
            }
        }

        if (existingIndex >= 0) {
            updated.set(existingIndex, item);
        } else {
            updated.add(item);
        }

        return updated;
    }

    private static <T extends HasStringId> List<T> removeById(List<T> source, String id) {
        return source.stream()
                .filter(item -> !item.id().equals(id))
                .toList();
    }

    public interface HasStringId {
        String id();
    }

    public record Units(String weight, String height, String energy) {
    }

    public record Height(double value, String unit) {
    }

    public record UserSettings(
            Integer calorieTarget,
            Integer proteinTarget,
            Boolean showStreaks,
            Double defaultWeightIncrement
    ) {
    }

    public record UserProfile(
            String id,
            String name,
            String nickname,
            Integer age,
            Height height,
            String goal,
            String experience,
            Units units,
            String activityLevel,
            String injuries,
            UserSettings settings
    ) {
    }

    public record Exercise(
            String id,
            String name,
            List<String> primaryMuscles,
            List<String> secondaryMuscles,
            String equipment,
            String category,
            String difficulty,
            List<String> cues,
            String mediaUrl,
            List<String> variations,
            boolean isCustom,
            String createdAt
    ) implements HasStringId {
        public Exercise {
            primaryMuscles = primaryMuscles == null ? List.of() : List.copyOf(primaryMuscles);
            secondaryMuscles = secondaryMuscles == null ? List.of() : List.copyOf(secondaryMuscles);
            cues = cues == null ? List.of() : List.copyOf(cues);
            variations = variations == null ? List.of() : List.copyOf(variations);
        }
    }

    public record ProgramTemplate(
            String id,
            String name,
            List<ProgramWeek> weeks
    ) implements HasStringId {
        public ProgramTemplate {
            weeks = weeks == null ? List.of() : List.copyOf(weeks);
        }
    }

    public record ProgramWeek(int weekNumber, List<ProgramDay> days) {
        public ProgramWeek {
            days = days == null ? List.of() : List.copyOf(days);
        }
    }

    public record ProgramDay(
            String id,
            String name,
            List<ProgramExercise> exercises
    ) implements HasStringId {
        public ProgramDay {
            exercises = exercises == null ? List.of() : List.copyOf(exercises);
        }
    }

    public record ProgramExercise(
            String exerciseId,
            int sets,
            String reps,
            String rest,
            String rpe,
            String tempo,
            String warmup
    ) {
    }

    public record WorkoutSession(
            String id,
            String startedAt,
            String endedAt,
            Integer durationMin,
            String notes,
            String programDayId,
            List<WorkoutExercise> exercises
    ) implements HasStringId {
        public WorkoutSession {
            exercises = exercises == null ? List.of() : List.copyOf(exercises);
        }
    }

    public record WorkoutExercise(
            String exerciseId,
            String target,
            boolean hitTarget,
            String topSet,
            String backoff,
            List<SetEntry> sets
    ) {
        public WorkoutExercise {
            sets = sets == null ? List.of() : List.copyOf(sets);
        }
    }

    public record SetEntry(
            int setNumber,
            double weight,
            int reps,
            Integer rpe,
            Integer restSec,
            String note
    ) {
    }

    public record BodyWeightEntry(String id, String date, double weight) implements HasStringId {
    }

    public record ProgressPhoto(
            String id,
            String takenAt,
            String label,
            String imageUrl
    ) implements HasStringId {
    }

    public record MeasurementEntry(
            String id,
            String date,
            Double waist,
            Double chest,
            Double hips,
            Double arms,
            Double thighs,
            List<ProgressPhoto> photos
    ) implements HasStringId {
        public MeasurementEntry {
            photos = photos == null ? List.of() : List.copyOf(photos);
        }
    }

    public record NutritionDaySummary(
            String id,
            String date,
            int calories,
            int protein,
            int carbs,
            int fat,
            double waterL,
            Integer fiber
    ) implements HasStringId {
    }

    public record MealTemplate(
            String id,
            String name,
            int calories,
            int protein,
            int carbs,
            int fat,
            List<String> tags
    ) implements HasStringId {
        public MealTemplate {
            tags = tags == null ? List.of() : List.copyOf(tags);
        }
    }

    public record RecoveryEntry(
            String id,
            String date,
            Double sleepHours,
            Integer sleepQuality,
            Integer steps,
            Integer soreness,
            String injuryNote
    ) implements HasStringId {
    }

    public record Goal(
            String id,
            String label,
            String deadline,
            String rule,
            String status
    ) implements HasStringId {
    }
}
