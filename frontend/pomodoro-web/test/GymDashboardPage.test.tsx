import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";

const useStateMock = vi.hoisted(() => vi.fn());

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useState: useStateMock,
  };
});

vi.mock("@/i18n/useI18n", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      interpolate(messages[key] ?? key, params),
    formatDate: (value: string) => value,
    formatNumber: (value: number) => String(value),
    translateValue: (_scope: string, rawValue: string) => rawValue,
  }),
}));

vi.mock("@/modules/gym/components/common/Card", () => ({
  Card: ({ children }: { children: unknown }) => <section>{children}</section>,
}));

vi.mock("@/modules/gym/components/common/SectionHeader", () => ({
  SectionHeader: ({ title, subtitle }: { title: string; subtitle?: string }) => (
    <header>
      <h1>{title}</h1>
      {subtitle ? <p>{subtitle}</p> : null}
    </header>
  ),
}));

vi.mock("@/modules/gym/components/common/Button", () => ({
  Button: ({ children }: { children: unknown }) => <button>{children}</button>,
}));

vi.mock("@/modules/gym/components/common/Badge", () => ({
  Badge: ({ children }: { children: unknown }) => <span>{children}</span>,
}));

vi.mock("@/modules/gym/components/charts/MiniBarChart", () => ({
  MiniBarChart: () => <div data-chart="true" />,
}));

vi.mock("@/components/disclosure/DisclosureSection", () => ({
  DisclosureSection: ({
    title,
    children,
  }: {
    title: string;
    children: unknown;
  }) => (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  ),
}));

vi.mock("@/modules/gym/services/gymRepository", () => ({
  gymRepository: {
    getUser: vi.fn(),
    listPrograms: vi.fn(),
    listWorkouts: vi.fn(),
    listBodyWeight: vi.fn(),
    listGoals: vi.fn(),
    getNutritionDay: vi.fn(),
    listNutritionRange: vi.fn(),
  },
}));

import { GymDashboardPage } from "@/modules/gym/pages/GymDashboardPage/GymDashboardPage";
import type {
  BodyWeightEntry,
  Goal,
  NutritionDaySummary,
  ProgramTemplate,
  UserProfile,
  WorkoutSession,
} from "@/modules/gym/domain/types";

const messages: Record<string, string> = {
  "gym.dashboard.title": "Gym Dashboard",
  "gym.dashboard.subtitle": "Welcome back{{suffix}}.",
  "gym.dashboard.todayAction": "Today's action",
  "gym.dashboard.inProgressBadge": "In progress",
  "gym.dashboard.readyBadge": "Ready",
  "gym.dashboard.needsSetupBadge": "Needs attention",
  "gym.dashboard.resumeTitle": "Resume {{day}}",
  "gym.dashboard.resumeBody":
    "You already have a live workout session. Jump back in and keep logging from where you stopped.",
  "gym.dashboard.resumeAction": "Resume workout",
  "gym.dashboard.viewHistory": "View history",
  "gym.dashboard.startTitle": "Start {{day}}",
  "gym.dashboard.startBody":
    "This is the clearest next training move today. Open the session and start logging immediately.",
  "gym.dashboard.start": "Start",
  "gym.dashboard.completeDayTitle": "Finish your program day",
  "gym.dashboard.completeDayBody":
    "Your current plan has no playable training day yet. Add enough exercise detail to unlock the next session.",
  "gym.dashboard.completeDayAction": "Fix program",
  "gym.dashboard.manageProgram": "Manage program",
  "gym.dashboard.currentProgram": "Current program: {{name}}",
  "gym.dashboard.exercisesCount": "{{count}} exercises",
  "gym.dashboard.noWorkoutReady": "No workout is ready yet.",
  "gym.dashboard.startedAt": "Started: {{time}}",
  "gym.dashboard.lastSessionAt": "Last session: {{date}}",
  "gym.dashboard.noCompletedYet": "No completed workouts yet.",
  "gym.dashboard.upNext": "Up next",
  "gym.dashboard.quickAccess": "Quick access",
  "gym.dashboard.quickAccessSubtitle":
    "Analytics, history, recovery, and setup stay close without competing with the main workout action.",
  "gym.dashboard.progressSnapshots": "Progress snapshots",
  "gym.dashboard.weeklySummary": "Weekly summary",
  "gym.dashboard.workouts": "Workouts",
  "gym.dashboard.totalVolume": "Total volume",
  "gym.dashboard.level": "Level",
  "gym.dashboard.momentum": "Training momentum",
  "gym.dashboard.xpProgress": "{{current}} / {{target}} XP to the next level",
  "gym.dashboard.weightTrend": "Weight trend",
  "gym.dashboard.last14Entries": "Last 14 entries",
  "gym.dashboard.noWeightData": "Log bodyweight entries to unlock this trend.",
  "gym.dashboard.goalsTitle": "Goals",
  "gym.dashboard.goalsSubtitle": "Active targets tied to your recorded data.",
  "gym.dashboard.manageGoals": "Manage goals",
  "gym.dashboard.noGoals": "No goals configured yet.",
  "gym.dashboard.nutritionToday": "Nutrition today",
  "gym.dashboard.noNutrition": "No nutrition data for today yet.",
  "gym.nav.workouts": "Workouts",
  "gym.nav.analytics": "Analytics",
  "gym.nav.recovery": "Recovery",
  "gym.nav.nutrition": "Nutrition",
  "gym.nav.body": "Body",
  "gym.nav.goals": "Goals",
  "gym.nav.programs": "Programs",
};

function interpolate(template: string, params?: Record<string, string | number>) {
  if (!params) {
    return template;
  }

  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(params[key] ?? ""));
}

function createProgramDay(id: string, name: string, exerciseCount: number) {
  return {
    id,
    name,
    exercises: Array.from({ length: exerciseCount }, (_, index) => ({
      exerciseId: `exercise-${id}-${index}`,
      sets: 3,
      reps: "8",
      rest: "90 sec",
    })),
  };
}

function renderDashboardPage({
  user = null,
  programs = [],
  workouts = [],
  bodyWeight = [],
  goals = [],
  nutritionRange = [],
  nutritionToday = null,
}: {
  user?: UserProfile | null;
  programs?: ProgramTemplate[];
  workouts?: WorkoutSession[];
  bodyWeight?: BodyWeightEntry[];
  goals?: Goal[];
  nutritionRange?: NutritionDaySummary[];
  nutritionToday?: NutritionDaySummary | null;
}) {
  useStateMock
    .mockImplementationOnce(() => [user, vi.fn()])
    .mockImplementationOnce(() => [programs, vi.fn()])
    .mockImplementationOnce(() => [workouts, vi.fn()])
    .mockImplementationOnce(() => [bodyWeight, vi.fn()])
    .mockImplementationOnce(() => [goals, vi.fn()])
    .mockImplementationOnce(() => [nutritionRange, vi.fn()])
    .mockImplementationOnce(() => [nutritionToday, vi.fn()]);

  return renderToStaticMarkup(
    <MemoryRouter>
      <GymDashboardPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useStateMock.mockReset();
});

describe("GymDashboardPage", () => {
  it("prioritizes resuming an unfinished workout and keeps other playable days as quick follow-ups", () => {
    const markup = renderDashboardPage({
      programs: [
        {
          id: "program-1",
          name: "Upper Lower",
          status: "active",
          weeks: [
            {
              weekNumber: 1,
              days: [
                createProgramDay("day-upper", "Upper A", 2),
                createProgramDay("day-lower", "Lower A", 1),
              ],
            },
          ],
        },
      ],
      workouts: [
        {
          id: "workout-open",
          startedAt: "2026-05-19T09:30:00.000Z",
          programDayId: "day-upper",
          exercises: [],
        },
      ],
    });

    expect(markup).toContain("Today&#x27;s action");
    expect(markup).toContain("Quick access");
    expect(markup).toContain("Progress snapshots");
    expect(markup).toContain("Resume Upper A");
    expect(markup).toContain("Resume workout");
    expect(markup).toContain("In progress");
    expect(markup).toContain("Level");
    expect(markup).toContain("Training momentum");
    expect(markup).toContain("0 / 500 XP to the next level");
    expect(markup).toContain('href="/gym/workout/start/day-upper"');
    expect(markup).toContain('href="/gym/workouts"');
    expect(markup).toContain("Started: 2026-05-19T09:30:00.000Z");
    expect(markup).toContain("Up next");
    expect(markup).toContain('href="/gym/workout/start/day-lower"');
    expect(markup).toContain(">Lower A<");
  });

  it("advances to the next playable day after the latest completed workout", () => {
    const markup = renderDashboardPage({
      programs: [
        {
          id: "program-1",
          name: "Upper Lower",
          status: "active",
          weeks: [
            {
              weekNumber: 1,
              days: [
                createProgramDay("day-upper", "Upper A", 2),
                createProgramDay("day-lower", "Lower A", 1),
              ],
            },
          ],
        },
      ],
      workouts: [
        {
          id: "workout-done",
          startedAt: "2026-05-18T09:30:00.000Z",
          endedAt: "2026-05-18T10:15:00.000Z",
          programDayId: "day-upper",
          exercises: [],
        },
      ],
    });

    expect(markup).toContain("Start Lower A");
    expect(markup).toContain("Ready");
    expect(markup).toContain('href="/gym/workout/start/day-lower"');
    expect(markup).toContain("Manage program");
    expect(markup).toContain('href="/gym/programs"');
    expect(markup).toContain("Last session: 2026-05-18T09:30:00.000Z");
    expect(markup).toContain(">Upper A<");
  });

  it("falls back to the fix-program state when the active plan has no playable day yet", () => {
    const markup = renderDashboardPage({
      programs: [
        {
          id: "program-1",
          name: "Upper Lower",
          status: "active",
          weeks: [
            {
              weekNumber: 1,
              days: [
                {
                  id: "day-incomplete",
                  name: "Upper A",
                  exercises: [
                    {
                      exerciseId: "",
                      sets: 3,
                      reps: "",
                      rest: "",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(markup).toContain("Finish your program day");
    expect(markup).toContain("Fix program");
    expect(markup).toContain("Needs attention");
    expect(markup).toContain('href="/gym/programs"');
    expect(markup).toContain("1 exercises");
  });
});
