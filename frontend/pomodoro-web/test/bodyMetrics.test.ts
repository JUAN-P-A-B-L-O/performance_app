import { describe, expect, it } from "vitest";
import {
  buildMeasurementSeries,
  calculateMetricDelta,
  filterBodyMetricEntries,
} from "@/modules/gym/domain/bodyMetrics";
import { calc7DayMovingAverage } from "@/modules/gym/domain/calculations";

describe("body metric domain helpers", () => {
  it("filters a range using the latest available metric date", () => {
    const entries = [
      { date: "2026-01-01", value: 1 },
      { date: "2026-03-01", value: 2 },
      { date: "2026-03-30", value: 3 },
    ];

    expect(filterBodyMetricEntries(entries, "30d").map((entry) => entry.date)).toEqual([
      "2026-03-01",
      "2026-03-30",
    ]);
  });

  it("builds a measurement series without replacing missing values with zero", () => {
    const series = buildMeasurementSeries(
      [
        { id: "m-1", date: "2026-01-01", waist: 82 },
        { id: "m-2", date: "2026-01-08", chest: 101 },
        { id: "m-3", date: "2026-01-15", waist: 80.5 },
      ],
      "waist"
    );

    expect(series).toEqual([
      { date: "2026-01-01", value: 82 },
      { date: "2026-01-15", value: 80.5 },
    ]);
    expect(calculateMetricDelta(series)).toBe(-1.5);
  });

  it("calculates the moving average from seven calendar days instead of seven records", () => {
    const result = calc7DayMovingAverage([
      { date: "2026-01-01", weight: 80 },
      { date: "2026-01-02", weight: 79 },
      { date: "2026-01-10", weight: 78 },
    ]);

    expect(result).toEqual([
      { date: "2026-01-01", avg: 80 },
      { date: "2026-01-02", avg: 79.5 },
      { date: "2026-01-10", avg: 78 },
    ]);
  });
});
