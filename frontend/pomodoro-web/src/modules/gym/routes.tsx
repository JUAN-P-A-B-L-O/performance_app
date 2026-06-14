import { Routes, Route } from "react-router-dom";
import { GymDashboardPage } from "./pages/GymDashboardPage/GymDashboardPage";
import { WorkoutPlayerPage } from "./pages/WorkoutPlayerPage/WorkoutPlayerPage";
import { WorkoutHistoryPage } from "./pages/WorkoutHistoryPage/WorkoutHistoryPage";
import { WorkoutDetailPage } from "./pages/WorkoutDetailPage/WorkoutDetailPage";
import { ExerciseLibraryPage } from "./pages/ExerciseLibraryPage/ExerciseLibraryPage";
import { ExerciseDetailPage } from "./pages/ExerciseDetailPage/ExerciseDetailPage";
import { ExerciseEditorPage } from "./pages/ExerciseEditorPage/ExerciseEditorPage";
import { ProgramBuilderPage } from "./pages/ProgramBuilderPage/ProgramBuilderPage";
import { NutritionPage } from "./pages/NutritionPage/NutritionPage";
import { BodyMetricsPage } from "./pages/BodyMetricsPage/BodyMetricsPage";
import { RecoveryPage } from "./pages/RecoveryPage/RecoveryPage";
import { SettingsPage } from "./pages/SettingsPage/SettingsPage";
import { GoalsPage } from "./pages/GoalsPage/GoalsPage";
import { GymAnalyticsPage } from "./pages/GymAnalyticsPage/GymAnalyticsPage";

export function GymRoutes() {
  return (
    <Routes>
      <Route index element={<GymDashboardPage />} />
      <Route path="analytics" element={<GymAnalyticsPage />} />
      <Route path="workout/start/:programDayId" element={<WorkoutPlayerPage />} />
      <Route path="workouts" element={<WorkoutHistoryPage />} />
      <Route path="workouts/:workoutId" element={<WorkoutDetailPage />} />
      <Route path="exercises" element={<ExerciseLibraryPage />} />
      <Route path="exercises/new" element={<ExerciseEditorPage />} />
      <Route path="exercises/:exerciseId" element={<ExerciseDetailPage />} />
      <Route path="exercises/:exerciseId/edit" element={<ExerciseEditorPage />} />
      <Route path="programs" element={<ProgramBuilderPage />} />
      <Route path="nutrition" element={<NutritionPage />} />
      <Route path="body" element={<BodyMetricsPage />} />
      <Route path="recovery" element={<RecoveryPage />} />
      <Route path="goals" element={<GoalsPage />} />
      <Route path="settings" element={<SettingsPage />} />
    </Routes>
  );
}
