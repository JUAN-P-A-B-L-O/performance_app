import { BodyWeightEntry, MeasurementEntry } from "../domain/types";

export const mockBodyWeights: BodyWeightEntry[] = [
  { id: "bw-1", date: "2024-08-01", weight: 77.5 },
  { id: "bw-2", date: "2024-08-02", weight: 77.3 },
  { id: "bw-3", date: "2024-08-03", weight: 77.4 },
  { id: "bw-4", date: "2024-08-04", weight: 77.2 },
  { id: "bw-5", date: "2024-08-05", weight: 77.6 },
  { id: "bw-6", date: "2024-08-06", weight: 77.1 },
  { id: "bw-7", date: "2024-08-07", weight: 77.2 },
];

export const mockMeasurements: MeasurementEntry[] = [
  {
    id: "measure-1",
    date: "2024-08-01",
    waist: 82,
    chest: 101,
    arms: 36,
    thighs: 58,
    photos: [],
  },
  {
    id: "measure-2",
    date: "2024-08-05",
    waist: 81.4,
    chest: 101.2,
    hips: 95.5,
    thighs: 58.2,
    photos: [],
  },
];
