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
    translateValue: (_scope: string, rawValue: string) => rawValue,
  }),
}));

vi.mock("@/components/disclosure/DisclosureSection", () => ({
  DisclosureSection: ({
    title,
    hint,
    defaultOpen,
    summaryAside,
    children,
  }: {
    title: string;
    hint: string;
    defaultOpen?: boolean;
    summaryAside?: unknown;
    children: unknown;
  }) => (
    <section data-title={title} data-hint={hint} data-default-open={String(Boolean(defaultOpen))}>
      {summaryAside}
      {children}
    </section>
  ),
}));

vi.mock("@/modules/gym/components/common/SectionHeader", () => ({
  SectionHeader: ({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: unknown }) => (
    <header>
      <h1>{title}</h1>
      {subtitle ? <p>{subtitle}</p> : null}
      {actions}
    </header>
  ),
}));

vi.mock("@/modules/gym/components/common/Card", () => ({
  Card: ({ children }: { children: unknown }) => <section>{children}</section>,
}));

vi.mock("@/modules/gym/components/common/Button", () => ({
  Button: ({
    children,
    disabled,
  }: {
    children: unknown;
    disabled?: boolean;
  }) => <button disabled={disabled}>{children}</button>,
}));

vi.mock("@/modules/gym/components/common/Input", () => ({
  Input: ({
    value,
    placeholder,
  }: {
    value?: string | number;
    placeholder?: string;
  }) => <input value={value} placeholder={placeholder} readOnly />,
}));

vi.mock("@/modules/gym/services/gymRepository", () => ({
  gymRepository: {
    listPrograms: vi.fn(),
    listExercises: vi.fn(),
    duplicateProgram: vi.fn(),
    saveProgram: vi.fn(),
    getProgram: vi.fn(),
    deleteProgram: vi.fn(),
  },
}));

import { ProgramBuilderPage } from "@/modules/gym/pages/ProgramBuilderPage/ProgramBuilderPage";
import type { Exercise, ProgramTemplate } from "@/modules/gym/domain/types";

const messages: Record<string, string> = {
  "gym.programs.title": "Programs",
  "gym.programs.subtitle": "Create, edit, organize, and run your training plans.",
  "gym.programs.totalPrograms": "Programs: {{count}}",
  "gym.programs.newProgramName": "New Program",
  "gym.programs.weeks": "Weeks: {{count}}",
  "gym.programs.playableDays": "Playable days: {{count}}",
  "gym.dashboard.exercisesCount": "{{count}} exercises",
  "gym.programs.active": "Active",
  "gym.programs.archived": "Archived",
  "gym.programs.unsaved": "Unsaved changes",
  "gym.programs.empty": "No programs yet.",
  "gym.programs.structure": "Program structure",
  "gym.programs.save": "Save",
  "gym.programs.name": "Name",
  "gym.programs.namePlaceholder": "Program name",
  "gym.programs.manage": "Manage program",
  "gym.programs.manageHint":
    "Duplicate, archive, reset, and delete stay available here without crowding the editing flow.",
  "gym.programs.duplicate": "Duplicate",
  "gym.programs.archive": "Archive",
  "gym.programs.restore": "Restore",
  "gym.programs.reset": "Reset",
  "gym.programs.delete": "Delete",
  "gym.programs.validation": "Validation",
  "gym.programs.validationHint":
    "Incomplete items stay editable, but only playable days can start workouts.",
  "gym.programs.ready": "Program is ready for workouts.",
  "gym.programs.issuesSummary": "{{count}} issue(s) still need attention.",
  "gym.programs.issueBlankName": "Add a program name.",
  "gym.programs.issueMissingExercise": "{{count}} exercise slot(s) need an exercise.",
  "gym.programs.issueUnknownExercise":
    "{{count}} exercise slot(s) reference deleted exercises.",
  "gym.programs.issueMissingPrescription":
    "{{count}} exercise slot(s) need sets, reps, or rest.",
  "gym.programs.week": "Week {{number}}",
  "gym.programs.days": "Days: {{count}}",
  "gym.programs.moveUp": "Move up",
  "gym.programs.moveDown": "Move down",
  "gym.programs.removeWeek": "Remove week",
  "gym.programs.addWeek": "Add week",
  "gym.programs.startWorkout": "Start workout",
  "gym.programs.incompleteDay": "Incomplete day",
  "gym.programs.removeDay": "Remove day",
  "gym.programs.exercise": "Exercise",
};

function interpolate(template: string, params?: Record<string, string | number>) {
  if (!params) {
    return template;
  }

  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(params[key] ?? ""));
}

function renderProgramBuilderPage({
  programs,
  exercises = [],
  selectedProgramId,
  dirtyProgramIds = [],
  isSaving = false,
  statusMessage = "",
}: {
  programs: ProgramTemplate[];
  exercises?: Exercise[];
  selectedProgramId: string | null;
  dirtyProgramIds?: string[];
  isSaving?: boolean;
  statusMessage?: string;
}) {
  useStateMock
    .mockImplementationOnce(() => [programs, vi.fn()])
    .mockImplementationOnce(() => [exercises, vi.fn()])
    .mockImplementationOnce(() => [selectedProgramId, vi.fn()])
    .mockImplementationOnce(() => [dirtyProgramIds, vi.fn()])
    .mockImplementationOnce(() => [isSaving, vi.fn()])
    .mockImplementationOnce(() => [statusMessage, vi.fn()]);

  return renderToStaticMarkup(
    <MemoryRouter>
      <ProgramBuilderPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  useStateMock.mockReset();
});

describe("ProgramBuilderPage", () => {
  it("opens validation by default and surfaces issue counts when the selected program is incomplete", () => {
    const markup = renderProgramBuilderPage({
      selectedProgramId: "program-1",
      statusMessage: "Saved",
      programs: [
        {
          id: "program-1",
          name: "",
          status: "active",
          weeks: [
            {
              weekNumber: 1,
              days: [
                {
                  id: "day-1",
                  name: "Upper A",
                  exercises: [
                    {
                      exerciseId: "deleted-exercise",
                      sets: 0,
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

    expect(markup).toContain('data-title="Validation"');
    expect(markup).toContain('data-default-open="true"');
    expect(markup).toContain("3 issue(s) still need attention.");
    expect(markup).toContain(">Saved<");
    expect(markup).toContain(">Add a program name.<");
    expect(markup).toContain(">1 exercise slot(s) reference deleted exercises.<");
    expect(markup).toContain(">1 exercise slot(s) need sets, reps, or rest.<");
  });

  it("keeps validation collapsed when the selected program is ready and has no status badge", () => {
    const markup = renderProgramBuilderPage({
      selectedProgramId: "program-1",
      exercises: [
        {
          id: "exercise-1",
          name: "Bench Press",
          primaryMuscles: [],
          secondaryMuscles: [],
          equipment: "Barbell",
          category: "Strength",
          difficulty: "Intermediate",
          cues: [],
          variations: [],
          isCustom: false,
          createdAt: "2026-05-20T00:00:00.000Z",
        },
      ],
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
                  id: "day-1",
                  name: "Upper A",
                  exercises: [
                    {
                      exerciseId: "exercise-1",
                      sets: 3,
                      reps: "8",
                      rest: "90 sec",
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    });

    expect(markup).toContain('data-title="Validation"');
    expect(markup).toContain('data-default-open="false"');
    expect(markup).toContain("Program is ready for workouts.");
    expect(markup).not.toContain(">Saved<");
  });
});
