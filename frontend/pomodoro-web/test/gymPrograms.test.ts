import { describe, expect, it } from "vitest";
import {
  duplicateProgram,
  isProgramDayPlayable,
  normalizeProgram,
} from "@/modules/gym/domain/programs";
import type { ProgramDay, ProgramTemplate } from "@/modules/gym/domain/types";

describe("gym program domain helpers", () => {
  it("marks a day as playable when at least one exercise has a full prescription", () => {
    const day: ProgramDay = {
      id: "day-1",
      name: "Upper A",
      exercises: [
        { exerciseId: "", sets: 3, reps: "8", rest: "90 sec" },
        { exerciseId: "bench-press", sets: 4, reps: "6-8", rest: "120 sec" },
      ],
    };

    expect(isProgramDayPlayable(day)).toBe(true);
  });

  it("marks a day as incomplete when no exercise is playable", () => {
    const day: ProgramDay = {
      id: "day-1",
      name: "Upper A",
      exercises: [
        { exerciseId: "", sets: 3, reps: "8", rest: "90 sec" },
        { exerciseId: "bench-press", sets: 0, reps: "", rest: "" },
      ],
    };

    expect(isProgramDayPlayable(day)).toBe(false);
  });

  it("normalizes archived programs into editable defaults", () => {
    const program = normalizeProgram({
      id: "program-1",
      name: "Archive Me",
      status: "archived",
      weeks: [{ weekNumber: 9, days: [] }],
    });

    expect(program.status).toBe("archived");
    expect(program.weeks).toHaveLength(1);
    expect(program.weeks[0].weekNumber).toBe(1);
    expect(program.weeks[0].days).toHaveLength(1);
    expect(program.weeks[0].days[0].name).toBe("Day 1.1");
    expect(program.weeks[0].days[0].exercises).toEqual([
      {
        exerciseId: "",
        sets: 3,
        reps: "8-10",
        rest: "90 sec",
        rpe: "",
        tempo: "",
        warmup: "",
      },
    ]);
  });

  it("duplicates programs with new ids and cloned exercise data", () => {
    const original: ProgramTemplate = {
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
                  exerciseId: "bench-press",
                  sets: 4,
                  reps: "6-8",
                  rest: "120 sec",
                  rpe: "8",
                  tempo: "31X0",
                  warmup: "2 ramp-up sets",
                },
              ],
            },
          ],
        },
      ],
    };

    const copy = duplicateProgram(original);

    expect(copy.id).not.toBe(original.id);
    expect(copy.name).toBe("Upper Lower (Copy)");
    expect(copy.weeks[0].days[0].id).not.toBe(original.weeks[0].days[0].id);
    expect(copy.weeks[0].days[0].exercises).toEqual(original.weeks[0].days[0].exercises);
    expect(copy.weeks[0].days[0].exercises[0]).not.toBe(original.weeks[0].days[0].exercises[0]);
  });
});
