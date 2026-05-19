package com.juan.performanceApp.gym.application.service;

import com.juan.performanceApp.gym.domain.model.GymSnapshot;
import com.juan.performanceApp.user.domain.model.User;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class GymSnapshotSeedFactory {

    public GymSnapshot createFor(User user) {
        String displayName = user.getName();
        String nickname = displayName == null || displayName.isBlank()
                ? "U"
                : displayName.substring(0, 1).toUpperCase();

        return new GymSnapshot(
                new GymSnapshot.UserProfile(
                        user.getId().toString(),
                        displayName,
                        nickname,
                        29,
                        new GymSnapshot.Height(178, "cm"),
                        "strength",
                        "intermediate",
                        new GymSnapshot.Units("kg", "cm", "calories"),
                        "Moderately active",
                        "Mild right shoulder limitation",
                        new GymSnapshot.UserSettings(2600, 175, true, 2.5)
                ),
                exercises(),
                programs(),
                workouts(),
                bodyWeight(),
                measurements(),
                nutrition(),
                mealTemplates(),
                recovery(),
                goals()
        );
    }

    private List<GymSnapshot.Exercise> exercises() {
        return List.of(
                new GymSnapshot.Exercise("ex-1", "Bench Press", List.of("Chest"), List.of("Triceps", "Front Delts"), "barbell", "compound", "intermediate", List.of("Feet planted", "Upper-back tight", "Touch lower chest"), "https://example.com/bench-press", List.of("Paused Bench Press", "Close Grip Bench"), false, "2024-01-01"),
                new GymSnapshot.Exercise("ex-2", "Back Squat", List.of("Quads", "Glutes"), List.of("Core", "Adductors"), "barbell", "compound", "intermediate", List.of("Brace core", "Drive knees out", "Sit between hips"), null, List.of("Pause Squat", "Front Squat"), false, "2024-01-01"),
                new GymSnapshot.Exercise("ex-3", "Romanian Deadlift", List.of("Hamstrings", "Glutes"), List.of("Lower Back"), "barbell", "compound", "intermediate", List.of("Hinge hips back", "Soft knees", "Keep bar close"), null, List.of("Dumbbell RDL", "Single-Leg RDL"), false, "2024-01-01"),
                new GymSnapshot.Exercise("ex-4", "Pull-Up", List.of("Lats"), List.of("Biceps", "Upper Back"), "bodyweight", "compound", "advanced", List.of("Drive elbows down", "Stay tall", "Full hang"), null, List.of("Assisted Pull-Up", "Neutral Grip Pull-Up"), false, "2024-01-01"),
                new GymSnapshot.Exercise("ex-5", "Incline Dumbbell Press", List.of("Upper Chest"), List.of("Triceps", "Front Delts"), "dumbbell", "compound", "beginner", List.of("45° bench", "Control the descent", "Drive through palms"), null, List.of("Neutral Grip Incline", "Incline Machine Press"), false, "2024-01-02"),
                new GymSnapshot.Exercise("ex-6", "Seated Cable Row", List.of("Mid Back"), List.of("Biceps", "Rear Delts"), "cable", "compound", "beginner", List.of("Chest up", "Elbows tight", "Pause at squeeze"), null, List.of("Wide Grip Row", "Single Arm Row"), false, "2024-01-02"),
                new GymSnapshot.Exercise("ex-7", "Leg Press", List.of("Quads"), List.of("Glutes"), "machine", "compound", "beginner", List.of("Full foot contact", "Control depth", "Drive through mid-foot"), null, List.of("Single-Leg Press", "High Foot Press"), false, "2024-01-03"),
                new GymSnapshot.Exercise("ex-8", "Lat Pulldown", List.of("Lats"), List.of("Biceps", "Upper Back"), "machine", "compound", "beginner", List.of("Pull to upper chest", "Stay tall", "Control the return"), null, List.of("Neutral Grip", "Single Arm"), false, "2024-01-03"),
                new GymSnapshot.Exercise("ex-9", "Lateral Raise", List.of("Side Delts"), List.of("Upper Traps"), "dumbbell", "isolation", "beginner", List.of("Soft elbows", "Raise to shoulder", "Lead with elbows"), null, List.of("Cable Lateral Raise", "Machine Lateral Raise"), false, "2024-01-04"),
                new GymSnapshot.Exercise("ex-10", "Barbell Curl", List.of("Biceps"), List.of("Forearms"), "barbell", "isolation", "beginner", List.of("Elbows pinned", "Full extension", "Squeeze at top"), null, List.of("EZ Curl", "Incline Curl"), false, "2024-01-04"),
                new GymSnapshot.Exercise("ex-11", "Triceps Pressdown", List.of("Triceps"), List.of("Forearms"), "cable", "isolation", "beginner", List.of("Elbows locked", "Straight wrists", "Full extension"), null, List.of("Rope Pressdown", "Single Arm Pressdown"), false, "2024-01-04"),
                new GymSnapshot.Exercise("ex-12", "Plank", List.of("Core"), List.of("Glutes"), "bodyweight", "isolation", "beginner", List.of("Ribs down", "Glutes tight", "Hold steady"), null, List.of("Side Plank", "Weighted Plank"), false, "2024-01-05")
        );
    }

    private List<GymSnapshot.ProgramTemplate> programs() {
        return List.of(
                new GymSnapshot.ProgramTemplate(
                        "program-1",
                        "Upper / Lower 4-Day",
                        List.of(
                                new GymSnapshot.ProgramWeek(
                                        1,
                                        List.of(
                                                new GymSnapshot.ProgramDay(
                                                        "day-1",
                                                        "Upper A",
                                                        List.of(
                                                                new GymSnapshot.ProgramExercise("ex-1", 4, "5-8", "2-3 min", "7-8", "2-0-1", "2 warm-up sets"),
                                                                new GymSnapshot.ProgramExercise("ex-6", 3, "8-12", "90 sec", "8", null, null),
                                                                new GymSnapshot.ProgramExercise("ex-9", 3, "12-15", "60 sec", null, null, null)
                                                        )
                                                ),
                                                new GymSnapshot.ProgramDay(
                                                        "day-2",
                                                        "Lower A",
                                                        List.of(
                                                                new GymSnapshot.ProgramExercise("ex-2", 4, "4-6", "3 min", "8", null, null),
                                                                new GymSnapshot.ProgramExercise("ex-3", 3, "6-8", "2 min", "8", null, null),
                                                                new GymSnapshot.ProgramExercise("ex-12", 3, "30-45s", "60 sec", null, null, null)
                                                        )
                                                )
                                        )
                                )
                        )
                )
        );
    }

    private List<GymSnapshot.WorkoutSession> workouts() {
        return List.of(
                new GymSnapshot.WorkoutSession(
                        "workout-1",
                        "2024-08-01T18:10:00.000Z",
                        "2024-08-01T19:20:00.000Z",
                        70,
                        "Felt strong, good sleep.",
                        "day-1",
                        List.of(
                                new GymSnapshot.WorkoutExercise("ex-1", "4x6 @ RPE 8", true, "82.5kg x 6", "75kg x 3 x 6", List.of(
                                        new GymSnapshot.SetEntry(1, 82.5, 6, 8, 150, null),
                                        new GymSnapshot.SetEntry(2, 80, 6, 8, 150, null),
                                        new GymSnapshot.SetEntry(3, 80, 6, 8, 150, null),
                                        new GymSnapshot.SetEntry(4, 77.5, 6, 8, 150, null)
                                )),
                                new GymSnapshot.WorkoutExercise("ex-6", "3x10", true, null, null, List.of(
                                        new GymSnapshot.SetEntry(1, 55, 10, 7, 90, null),
                                        new GymSnapshot.SetEntry(2, 55, 10, 7, 90, null),
                                        new GymSnapshot.SetEntry(3, 55, 10, 8, 90, null)
                                ))
                        )
                ),
                new GymSnapshot.WorkoutSession(
                        "workout-2",
                        "2024-08-04T17:45:00.000Z",
                        "2024-08-04T19:00:00.000Z",
                        75,
                        "Lower day, quads tight.",
                        "day-2",
                        List.of(
                                new GymSnapshot.WorkoutExercise("ex-2", "4x5 @ RPE 8", true, "120kg x 5", null, List.of(
                                        new GymSnapshot.SetEntry(1, 120, 5, 8, 180, null),
                                        new GymSnapshot.SetEntry(2, 117.5, 5, 8, 180, null),
                                        new GymSnapshot.SetEntry(3, 117.5, 5, 8, 180, null),
                                        new GymSnapshot.SetEntry(4, 115, 5, 8, 180, null)
                                )),
                                new GymSnapshot.WorkoutExercise("ex-3", "3x8", true, null, null, List.of(
                                        new GymSnapshot.SetEntry(1, 100, 8, 8, 150, null),
                                        new GymSnapshot.SetEntry(2, 100, 8, 8, 150, null),
                                        new GymSnapshot.SetEntry(3, 95, 8, 8, 150, null)
                                ))
                        )
                ),
                new GymSnapshot.WorkoutSession(
                        "workout-3",
                        "2024-08-07T18:00:00.000Z",
                        "2024-08-07T19:10:00.000Z",
                        70,
                        "Upper day, chased volume.",
                        "day-1",
                        List.of(
                                new GymSnapshot.WorkoutExercise("ex-1", "4x7", true, "85kg x 7", null, List.of(
                                        new GymSnapshot.SetEntry(1, 85, 7, 8, 150, null),
                                        new GymSnapshot.SetEntry(2, 82.5, 7, 8, 150, null),
                                        new GymSnapshot.SetEntry(3, 82.5, 7, 8, 150, null),
                                        new GymSnapshot.SetEntry(4, 80, 7, 8, 150, null)
                                )),
                                new GymSnapshot.WorkoutExercise("ex-9", "3x15", true, null, null, List.of(
                                        new GymSnapshot.SetEntry(1, 10, 15, 7, 60, null),
                                        new GymSnapshot.SetEntry(2, 10, 15, 7, 60, null),
                                        new GymSnapshot.SetEntry(3, 10, 15, 7, 60, null)
                                ))
                        )
                )
        );
    }

    private List<GymSnapshot.BodyWeightEntry> bodyWeight() {
        return List.of(
                new GymSnapshot.BodyWeightEntry("bw-1", "2024-08-01", 77.5),
                new GymSnapshot.BodyWeightEntry("bw-2", "2024-08-02", 77.3),
                new GymSnapshot.BodyWeightEntry("bw-3", "2024-08-03", 77.4),
                new GymSnapshot.BodyWeightEntry("bw-4", "2024-08-04", 77.2),
                new GymSnapshot.BodyWeightEntry("bw-5", "2024-08-05", 77.6),
                new GymSnapshot.BodyWeightEntry("bw-6", "2024-08-06", 77.1),
                new GymSnapshot.BodyWeightEntry("bw-7", "2024-08-07", 77.2)
        );
    }

    private List<GymSnapshot.MeasurementEntry> measurements() {
        return List.of(
                new GymSnapshot.MeasurementEntry("measure-1", "2024-08-01", 82.0, 101.0, null, 36.0, 58.0, List.of()),
                new GymSnapshot.MeasurementEntry("measure-2", "2024-08-05", 81.4, 101.2, 95.5, null, 58.2, List.of())
        );
    }

    private List<GymSnapshot.NutritionDaySummary> nutrition() {
        return List.of(
                new GymSnapshot.NutritionDaySummary("nutrition-1", "2024-08-01", 2520, 170, 275, 70, 2.6, 28),
                new GymSnapshot.NutritionDaySummary("nutrition-2", "2024-08-02", 2600, 180, 290, 72, 2.8, 29),
                new GymSnapshot.NutritionDaySummary("nutrition-3", "2024-08-03", 2450, 165, 260, 68, 2.5, 26),
                new GymSnapshot.NutritionDaySummary("nutrition-4", "2024-08-04", 2700, 185, 305, 75, 3.1, 30),
                new GymSnapshot.NutritionDaySummary("nutrition-5", "2024-08-05", 2580, 172, 285, 71, 2.7, 27),
                new GymSnapshot.NutritionDaySummary("nutrition-6", "2024-08-06", 2650, 182, 295, 73, 3.0, 31),
                new GymSnapshot.NutritionDaySummary("nutrition-7", "2024-08-07", 2500, 168, 270, 69, 2.6, 28)
        );
    }

    private List<GymSnapshot.MealTemplate> mealTemplates() {
        return List.of(
                new GymSnapshot.MealTemplate("meal-1", "High Protein Breakfast", 520, 45, 50, 15, List.of("breakfast")),
                new GymSnapshot.MealTemplate("meal-2", "Quick Lunch Bowl", 680, 55, 70, 18, List.of("lunch")),
                new GymSnapshot.MealTemplate("meal-3", "Recovery Shake", 320, 35, 30, 6, List.of("snack"))
        );
    }

    private List<GymSnapshot.RecoveryEntry> recovery() {
        return List.of(
                new GymSnapshot.RecoveryEntry("rec-1", "2024-08-01", 7.5, 4, 8200, 3, null),
                new GymSnapshot.RecoveryEntry("rec-2", "2024-08-02", 7.0, 3, 7500, 4, null),
                new GymSnapshot.RecoveryEntry("rec-3", "2024-08-03", 8.0, 5, 9100, 2, null),
                new GymSnapshot.RecoveryEntry("rec-4", "2024-08-04", 6.5, 3, 6800, 4, null),
                new GymSnapshot.RecoveryEntry("rec-5", "2024-08-05", 7.2, 4, 8200, 3, null),
                new GymSnapshot.RecoveryEntry("rec-6", "2024-08-06", 7.8, 4, 8800, 2, null),
                new GymSnapshot.RecoveryEntry("rec-7", "2024-08-07", 6.9, 3, 7400, 4, "Left calf tightness")
        );
    }

    private List<GymSnapshot.Goal> goals() {
        return List.of(
                new GymSnapshot.Goal("goal-1", "Train 4 times in 7 days", "2026-12-31", "{\"type\":\"weekly_workouts\",\"target\":4}", "active"),
                new GymSnapshot.Goal("goal-2", "Hit 170g protein on 5 of 7 days", "2026-09-30", "{\"type\":\"weekly_protein_days\",\"targetDays\":5,\"proteinTarget\":170}", "active"),
                new GymSnapshot.Goal("goal-3", "Cut to 76.5kg", "2026-10-31", "{\"type\":\"body_weight\",\"direction\":\"at_most\",\"target\":76.5,\"unit\":\"kg\"}", "active")
        );
    }
}
