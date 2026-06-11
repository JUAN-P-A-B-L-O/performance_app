import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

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
    t: (key: string, params?: Record<string, string | number>) => {
      if (key === "gym.body.measurementChartLabel") {
        return `${params?.metric} evolution`;
      }
      return messages[key] ?? key;
    },
    formatDate: (value: string) => value,
    formatNumber: (value: number) => String(value),
    translateValue: (_scope: string, value: string) => value,
  }),
}));

vi.mock("@/modules/gym/services/gymRepository", () => ({
  gymRepository: {
    listBodyWeight: vi.fn(),
    listMeasurements: vi.fn(),
    addBodyWeight: vi.fn(),
    saveMeasurement: vi.fn(),
    deleteMeasurement: vi.fn(),
  },
}));

import { BodyMetricsPage } from "@/modules/gym/pages/BodyMetricsPage/BodyMetricsPage";

const messages: Record<string, string> = {
  "gym.body.evolution": "Body evolution",
  "gym.body.weightEvolution": "Weight evolution",
  "gym.body.weightChartLabel": "Weight evolution over time",
  "gym.body.waist": "Waist",
  "gym.body.chest": "Chest",
  "gym.body.hips": "Hips",
  "gym.body.arms": "Arms",
  "gym.body.thighs": "Thighs",
};

beforeEach(() => {
  useStateMock.mockReset();
});

describe("BodyMetricsPage", () => {
  it("shows line charts for weight and every supported body measurement", () => {
    useStateMock
      .mockImplementationOnce(() => [
        [
          { id: "bw-1", date: "2026-01-01", weight: 80 },
          { id: "bw-2", date: "2026-02-01", weight: 79 },
        ],
        vi.fn(),
      ])
      .mockImplementationOnce(() => [
        [
          {
            id: "m-1",
            date: "2026-01-01",
            waist: 82,
            chest: 101,
            hips: 96,
            arms: 36,
            thighs: 58,
          },
          {
            id: "m-2",
            date: "2026-02-01",
            waist: 81,
            chest: 102,
            hips: 95,
            arms: 36.5,
            thighs: 58.5,
          },
        ],
        vi.fn(),
      ])
      .mockImplementationOnce(() => ["", vi.fn()])
      .mockImplementationOnce(() => ["", vi.fn()])
      .mockImplementationOnce(() => [
        { waist: "", chest: "", hips: "", arms: "", thighs: "" },
        vi.fn(),
      ])
      .mockImplementationOnce(() => [[], vi.fn()])
      .mockImplementationOnce(() => ["90d", vi.fn()]);

    const markup = renderToStaticMarkup(<BodyMetricsPage />);

    expect(markup).toContain('aria-label="Weight evolution over time"');
    expect(markup).toContain('aria-label="Waist evolution"');
    expect(markup).toContain('aria-label="Chest evolution"');
    expect(markup).toContain('aria-label="Hips evolution"');
    expect(markup).toContain('aria-label="Arms evolution"');
    expect(markup).toContain('aria-label="Thighs evolution"');
    expect(markup.match(/role="img"/g)).toHaveLength(6);
  });
});
