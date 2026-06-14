package com.juan.performanceApp.gym.adapter.web;

import com.juan.performanceApp.gym.application.service.GymService;
import com.juan.performanceApp.gym.domain.model.GymSnapshot;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Validated
@RestController
@RequestMapping("/gym")
public class GymController {
    private final GymService gymService;

    public GymController(GymService gymService) {
        this.gymService = gymService;
    }

    @GetMapping("/user")
    public ResponseEntity<GymSnapshot.UserProfile> getUser() {
        return ResponseEntity.ok(gymService.getUserProfile());
    }

    @PutMapping("/user")
    public ResponseEntity<GymSnapshot.UserProfile> saveUser(
            @Valid @RequestBody GymSnapshot.UserProfile userProfile
    ) {
        return ResponseEntity.ok(gymService.saveUserProfile(userProfile));
    }

    @GetMapping("/exercises")
    public ResponseEntity<List<GymSnapshot.Exercise>> listExercises() {
        return ResponseEntity.ok(gymService.listExercises());
    }

    @GetMapping("/exercises/{id}")
    public ResponseEntity<GymSnapshot.Exercise> getExercise(@PathVariable @NotBlank String id) {
        GymSnapshot.Exercise exercise = gymService.getExercise(id);
        return exercise == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(exercise);
    }

    @PutMapping("/exercises/{id}")
    public ResponseEntity<GymSnapshot.Exercise> saveExercise(
            @PathVariable @NotBlank String id,
            @Valid @RequestBody GymSnapshot.Exercise exercise
    ) {
        return ResponseEntity.ok(gymService.saveExercise(id, exercise));
    }

    @GetMapping("/programs")
    public ResponseEntity<List<GymSnapshot.ProgramTemplate>> listPrograms() {
        return ResponseEntity.ok(gymService.listPrograms());
    }

    @GetMapping("/programs/{id}")
    public ResponseEntity<GymSnapshot.ProgramTemplate> getProgram(@PathVariable @NotBlank String id) {
        GymSnapshot.ProgramTemplate program = gymService.getProgram(id);
        return program == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(program);
    }

    @PutMapping("/programs/{id}")
    public ResponseEntity<GymSnapshot.ProgramTemplate> saveProgram(
            @PathVariable @NotBlank String id,
            @Valid @RequestBody GymSnapshot.ProgramTemplate program
    ) {
        return ResponseEntity.ok(gymService.saveProgram(id, program));
    }

    @PostMapping("/programs/{id}/duplicate")
    public ResponseEntity<Void> duplicateProgram(@PathVariable @NotBlank String id) {
        gymService.duplicateProgram(id);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }

    @GetMapping("/workouts")
    public ResponseEntity<List<GymSnapshot.WorkoutSession>> listWorkouts() {
        return ResponseEntity.ok(gymService.listWorkouts());
    }

    @GetMapping("/workouts/{id}")
    public ResponseEntity<GymSnapshot.WorkoutSession> getWorkout(@PathVariable @NotBlank String id) {
        GymSnapshot.WorkoutSession workout = gymService.getWorkout(id);
        return workout == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(workout);
    }

    @PutMapping("/workouts/{id}")
    public ResponseEntity<GymSnapshot.WorkoutSession> saveWorkout(
            @PathVariable @NotBlank String id,
            @Valid @RequestBody GymSnapshot.WorkoutSession workout
    ) {
        return ResponseEntity.ok(gymService.saveWorkout(id, workout));
    }

    @DeleteMapping("/workouts/{id}")
    public ResponseEntity<Void> deleteWorkout(@PathVariable @NotBlank String id) {
        gymService.deleteWorkout(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/body-weight")
    public ResponseEntity<List<GymSnapshot.BodyWeightEntry>> listBodyWeight() {
        return ResponseEntity.ok(gymService.listBodyWeight());
    }

    @PostMapping("/body-weight")
    public ResponseEntity<GymSnapshot.BodyWeightEntry> addBodyWeight(
            @Valid @RequestBody GymSnapshot.BodyWeightEntry entry
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(gymService.addBodyWeight(entry));
    }

    @DeleteMapping("/body-weight/{id}")
    public ResponseEntity<Void> deleteBodyWeight(@PathVariable @NotBlank String id) {
        gymService.deleteBodyWeight(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/measurements")
    public ResponseEntity<List<GymSnapshot.MeasurementEntry>> listMeasurements() {
        return ResponseEntity.ok(gymService.listMeasurements());
    }

    @PostMapping("/measurements")
    public ResponseEntity<GymSnapshot.MeasurementEntry> saveMeasurement(
            @Valid @RequestBody GymSnapshot.MeasurementEntry entry
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(gymService.saveMeasurement(entry));
    }

    @DeleteMapping("/measurements/{id}")
    public ResponseEntity<Void> deleteMeasurement(@PathVariable @NotBlank String id) {
        gymService.deleteMeasurement(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/nutrition/{date}")
    public ResponseEntity<GymSnapshot.NutritionDaySummary> getNutritionDay(
            @PathVariable @NotBlank String date
    ) {
        GymSnapshot.NutritionDaySummary day = gymService.getNutritionDay(date);
        return day == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(day);
    }

    @PutMapping("/nutrition/{date}")
    public ResponseEntity<GymSnapshot.NutritionDaySummary> upsertNutritionDay(
            @PathVariable @NotBlank String date,
            @Valid @RequestBody GymSnapshot.NutritionDaySummary day
    ) {
        return ResponseEntity.ok(gymService.upsertNutritionDay(date, day));
    }

    @GetMapping("/nutrition")
    public ResponseEntity<List<GymSnapshot.NutritionDaySummary>> listNutritionRange(
            @RequestParam @NotBlank String from,
            @RequestParam @NotBlank String to
    ) {
        return ResponseEntity.ok(gymService.listNutritionRange(from, to));
    }

    @GetMapping("/meal-templates")
    public ResponseEntity<List<GymSnapshot.MealTemplate>> listMealTemplates() {
        return ResponseEntity.ok(gymService.listMealTemplates());
    }

    @PutMapping("/meal-templates")
    public ResponseEntity<List<GymSnapshot.MealTemplate>> saveMealTemplates(
            @Valid @RequestBody List<GymSnapshot.MealTemplate> templates
    ) {
        return ResponseEntity.ok(gymService.saveMealTemplates(templates));
    }

    @GetMapping("/recovery/{date}")
    public ResponseEntity<GymSnapshot.RecoveryEntry> getRecoveryDay(
            @PathVariable @NotBlank String date
    ) {
        GymSnapshot.RecoveryEntry entry = gymService.getRecoveryDay(date);
        return entry == null ? ResponseEntity.notFound().build() : ResponseEntity.ok(entry);
    }

    @PutMapping("/recovery/{date}")
    public ResponseEntity<GymSnapshot.RecoveryEntry> upsertRecoveryDay(
            @PathVariable @NotBlank String date,
            @Valid @RequestBody GymSnapshot.RecoveryEntry entry
    ) {
        return ResponseEntity.ok(gymService.upsertRecoveryDay(date, entry));
    }

    @GetMapping("/recovery")
    public ResponseEntity<List<GymSnapshot.RecoveryEntry>> listRecoveryRange(
            @RequestParam @NotBlank String from,
            @RequestParam @NotBlank String to
    ) {
        return ResponseEntity.ok(gymService.listRecoveryRange(from, to));
    }

    @GetMapping("/goals")
    public ResponseEntity<List<GymSnapshot.Goal>> listGoals() {
        return ResponseEntity.ok(gymService.listGoals());
    }

    @PutMapping("/goals/{id}")
    public ResponseEntity<GymSnapshot.Goal> saveGoal(
            @PathVariable @NotBlank String id,
            @Valid @RequestBody GymSnapshot.Goal goal
    ) {
        return ResponseEntity.ok(gymService.saveGoal(id, goal));
    }
}
