import { MeasurementEntry } from "./types";

export type BodyMetricRangePreset = "30d" | "90d" | "180d" | "365d" | "all";
export type MeasurementField = "waist" | "chest" | "hips" | "arms" | "thighs";

export const measurementFields: MeasurementField[] = [
  "waist",
  "chest",
  "hips",
  "arms",
  "thighs",
];

const rangeDays: Record<Exclude<BodyMetricRangePreset, "all">, number> = {
  "30d": 30,
  "90d": 90,
  "180d": 180,
  "365d": 365,
};

function parseUtcDate(date: string) {
  return new Date(`${date.slice(0, 10)}T00:00:00.000Z`);
}

export function filterBodyMetricEntries<T extends { date: string }>(
  entries: T[],
  preset: BodyMetricRangePreset,
  latestDate?: string
) {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  if (preset === "all" || sorted.length === 0) {
    return sorted;
  }

  const endDate = latestDate ?? sorted[sorted.length - 1].date;
  const start = parseUtcDate(endDate);
  start.setUTCDate(start.getUTCDate() - (rangeDays[preset] - 1));
  const startDate = start.toISOString().slice(0, 10);

  return sorted.filter((entry) => entry.date >= startDate && entry.date <= endDate);
}

export function buildMeasurementSeries(
  entries: MeasurementEntry[],
  field: MeasurementField
) {
  return entries
    .filter((entry) => typeof entry[field] === "number")
    .map((entry) => ({
      date: entry.date,
      value: entry[field] as number,
    }));
}

export function calculateMetricDelta(entries: Array<{ value: number }>) {
  if (entries.length < 2) {
    return null;
  }

  return Number((entries[entries.length - 1].value - entries[0].value).toFixed(1));
}
