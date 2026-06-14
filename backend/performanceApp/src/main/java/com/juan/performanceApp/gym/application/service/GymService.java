package com.juan.performanceApp.gym.application.service;

import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.gym.domain.model.GymSnapshot;
import com.juan.performanceApp.gym.domain.repository.GymSnapshotRepository;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
public class GymService {
    private final GymSnapshotRepository gymSnapshotRepository;
    private final CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider;
    private final UserService userService;
    private final GymSnapshotSeedFactory gymSnapshotSeedFactory;

    public GymService(
            GymSnapshotRepository gymSnapshotRepository,
            CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider,
            UserService userService,
            GymSnapshotSeedFactory gymSnapshotSeedFactory
    ) {
        this.gymSnapshotRepository = gymSnapshotRepository;
        this.currentAuthenticatedUserProvider = currentAuthenticatedUserProvider;
        this.userService = userService;
        this.gymSnapshotSeedFactory = gymSnapshotSeedFactory;
    }

    public GymSnapshot.UserProfile getUserProfile() {
        return snapshot().user();
    }

    public GymSnapshot.UserProfile saveUserProfile(GymSnapshot.UserProfile userProfile) {
        ensureSameStringId(userProfile.id(), currentUserId().toString(), "user.id");
        return save(snapshot().withUser(userProfile)).user();
    }

    public List<GymSnapshot.Exercise> listExercises() {
        return snapshot().exercises();
    }

    public GymSnapshot.Exercise getExercise(String id) {
        return snapshot().exercises().stream().filter(item -> item.id().equals(id)).findFirst().orElse(null);
    }

    public GymSnapshot.Exercise saveExercise(String id, GymSnapshot.Exercise exercise) {
        ensureSameStringId(exercise.id(), id, "exercise.id");
        return save(snapshot().withExercise(exercise)).exercises().stream()
                .filter(item -> item.id().equals(id))
                .findFirst()
                .orElse(exercise);
    }

    public List<GymSnapshot.ProgramTemplate> listPrograms() {
        return snapshot().programs();
    }

    public GymSnapshot.ProgramTemplate getProgram(String id) {
        return snapshot().programs().stream().filter(item -> item.id().equals(id)).findFirst().orElse(null);
    }

    public GymSnapshot.ProgramTemplate saveProgram(String id, GymSnapshot.ProgramTemplate program) {
        ensureSameStringId(program.id(), id, "program.id");
        return save(snapshot().withProgram(program)).programs().stream()
                .filter(item -> item.id().equals(id))
                .findFirst()
                .orElse(program);
    }

    public void duplicateProgram(String id) {
        save(snapshot().duplicatedProgram(id));
    }

    public List<GymSnapshot.WorkoutSession> listWorkouts() {
        return snapshot().workouts().stream()
                .sorted(Comparator.comparing(GymSnapshot.WorkoutSession::startedAt))
                .toList();
    }

    public GymSnapshot.WorkoutSession getWorkout(String id) {
        return snapshot().workouts().stream().filter(item -> item.id().equals(id)).findFirst().orElse(null);
    }

    public GymSnapshot.WorkoutSession saveWorkout(String id, GymSnapshot.WorkoutSession workout) {
        ensureSameStringId(workout.id(), id, "workout.id");
        return save(snapshot().withWorkout(workout)).workouts().stream()
                .filter(item -> item.id().equals(id))
                .findFirst()
                .orElse(workout);
    }

    public void deleteWorkout(String id) {
        save(snapshot().withoutWorkout(id));
    }

    public List<GymSnapshot.BodyWeightEntry> listBodyWeight() {
        return snapshot().bodyWeight().stream()
                .sorted(Comparator.comparing(GymSnapshot.BodyWeightEntry::date))
                .toList();
    }

    public GymSnapshot.BodyWeightEntry addBodyWeight(GymSnapshot.BodyWeightEntry entry) {
        return save(snapshot().withBodyWeightEntry(entry)).bodyWeight().stream()
                .filter(item -> item.id().equals(entry.id()))
                .findFirst()
                .orElse(entry);
    }

    public void deleteBodyWeight(String id) {
        save(snapshot().withoutBodyWeightEntry(id));
    }

    public List<GymSnapshot.MeasurementEntry> listMeasurements() {
        return snapshot().measurements().stream()
                .sorted(Comparator.comparing(GymSnapshot.MeasurementEntry::date))
                .toList();
    }

    public GymSnapshot.MeasurementEntry saveMeasurement(GymSnapshot.MeasurementEntry entry) {
        return save(snapshot().withMeasurementEntry(entry)).measurements().stream()
                .filter(item -> item.id().equals(entry.id()))
                .findFirst()
                .orElse(entry);
    }

    public void deleteMeasurement(String id) {
        save(snapshot().withoutMeasurementEntry(id));
    }

    public GymSnapshot.NutritionDaySummary getNutritionDay(String date) {
        return snapshot().nutrition().stream()
                .filter(item -> item.date().equals(date))
                .findFirst()
                .orElse(null);
    }

    public GymSnapshot.NutritionDaySummary upsertNutritionDay(String date, GymSnapshot.NutritionDaySummary day) {
        ensureSameStringId(day.date(), date, "nutrition.date");
        return save(snapshot().withNutritionDay(day)).nutrition().stream()
                .filter(item -> item.date().equals(date))
                .findFirst()
                .orElse(day);
    }

    public List<GymSnapshot.NutritionDaySummary> listNutritionRange(String from, String to) {
        return snapshot().nutrition().stream()
                .filter(item -> item.date().compareTo(from) >= 0 && item.date().compareTo(to) <= 0)
                .sorted(Comparator.comparing(GymSnapshot.NutritionDaySummary::date))
                .toList();
    }

    public List<GymSnapshot.MealTemplate> listMealTemplates() {
        return snapshot().mealTemplates();
    }

    public List<GymSnapshot.MealTemplate> saveMealTemplates(List<GymSnapshot.MealTemplate> templates) {
        return save(snapshot().withMealTemplates(templates)).mealTemplates();
    }

    public GymSnapshot.RecoveryEntry getRecoveryDay(String date) {
        return snapshot().recovery().stream()
                .filter(item -> item.date().equals(date))
                .findFirst()
                .orElse(null);
    }

    public GymSnapshot.RecoveryEntry upsertRecoveryDay(String date, GymSnapshot.RecoveryEntry entry) {
        ensureSameStringId(entry.date(), date, "recovery.date");
        return save(snapshot().withRecoveryEntry(entry)).recovery().stream()
                .filter(item -> item.date().equals(date))
                .findFirst()
                .orElse(entry);
    }

    public List<GymSnapshot.RecoveryEntry> listRecoveryRange(String from, String to) {
        return snapshot().recovery().stream()
                .filter(item -> item.date().compareTo(from) >= 0 && item.date().compareTo(to) <= 0)
                .sorted(Comparator.comparing(GymSnapshot.RecoveryEntry::date))
                .toList();
    }

    public List<GymSnapshot.Goal> listGoals() {
        return snapshot().goals();
    }

    public GymSnapshot.Goal saveGoal(String id, GymSnapshot.Goal goal) {
        ensureSameStringId(goal.id(), id, "goal.id");
        return save(snapshot().withGoal(goal)).goals().stream()
                .filter(item -> item.id().equals(id))
                .findFirst()
                .orElse(goal);
    }

    private synchronized GymSnapshot snapshot() {
        UUID userId = currentUserId();
        GymSnapshot existing = gymSnapshotRepository.findByUserId(userId);

        if (existing != null) {
            return existing;
        }

        User user = userService.findUserById(userId);
        return gymSnapshotRepository.save(userId, gymSnapshotSeedFactory.createFor(user));
    }

    private GymSnapshot save(GymSnapshot snapshot) {
        return gymSnapshotRepository.save(currentUserId(), snapshot);
    }

    private UUID currentUserId() {
        return currentAuthenticatedUserProvider.requireUserId();
    }

    private void ensureSameStringId(String actual, String expected, String fieldName) {
        if (!Objects.equals(actual, expected)) {
            throw new IllegalArgumentException(fieldName + " must match the resource identifier");
        }
    }
}
