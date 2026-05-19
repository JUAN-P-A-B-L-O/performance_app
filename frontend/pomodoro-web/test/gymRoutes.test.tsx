import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

vi.mock("@/modules/gym/pages/GymDashboardPage/GymDashboardPage", () => ({
  GymDashboardPage: () => <main>Dashboard Page</main>,
}));

vi.mock("@/modules/gym/pages/WorkoutPlayerPage/WorkoutPlayerPage", () => ({
  WorkoutPlayerPage: () => <main>Workout Player Page</main>,
}));

vi.mock("@/modules/gym/pages/WorkoutHistoryPage/WorkoutHistoryPage", () => ({
  WorkoutHistoryPage: () => <main>Workout History Page</main>,
}));

vi.mock("@/modules/gym/pages/WorkoutDetailPage/WorkoutDetailPage", () => ({
  WorkoutDetailPage: () => <main>Workout Detail Page</main>,
}));

vi.mock("@/modules/gym/pages/ExerciseLibraryPage/ExerciseLibraryPage", () => ({
  ExerciseLibraryPage: () => <main>Exercise Library Page</main>,
}));

vi.mock("@/modules/gym/pages/ExerciseDetailPage/ExerciseDetailPage", () => ({
  ExerciseDetailPage: () => <main>Exercise Detail Page</main>,
}));

vi.mock("@/modules/gym/pages/ExerciseEditorPage/ExerciseEditorPage", () => ({
  ExerciseEditorPage: () => <main>Exercise Editor Page</main>,
}));

vi.mock("@/modules/gym/pages/ProgramBuilderPage/ProgramBuilderPage", () => ({
  ProgramBuilderPage: () => <main>Program Builder Page</main>,
}));

vi.mock("@/modules/gym/pages/NutritionPage/NutritionPage", () => ({
  NutritionPage: () => <main>Nutrition Page</main>,
}));

vi.mock("@/modules/gym/pages/BodyMetricsPage/BodyMetricsPage", () => ({
  BodyMetricsPage: () => <main>Body Metrics Page</main>,
}));

vi.mock("@/modules/gym/pages/RecoveryPage/RecoveryPage", () => ({
  RecoveryPage: () => <main>Recovery Page</main>,
}));

vi.mock("@/modules/gym/pages/SettingsPage/SettingsPage", () => ({
  SettingsPage: () => <main>Settings Page</main>,
}));

vi.mock("@/modules/gym/pages/GoalsPage/GoalsPage", () => ({
  GoalsPage: () => <main>Goals Page</main>,
}));

vi.mock("@/modules/gym/pages/GymAnalyticsPage/GymAnalyticsPage", () => ({
  GymAnalyticsPage: () => <main>Gym Analytics Page</main>,
}));

import { GymRoutes } from "@/modules/gym/routes";

describe("GymRoutes", () => {
  it("renders the analytics page on the /gym/analytics route", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/analytics"]}>
        <GymRoutes />
      </MemoryRouter>
    );

    expect(markup).toContain("Gym Analytics Page");
  });

  it("renders the goals page on the /gym/goals route", () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/goals"]}>
        <GymRoutes />
      </MemoryRouter>
    );

    expect(markup).toContain("Goals Page");
  });
});
