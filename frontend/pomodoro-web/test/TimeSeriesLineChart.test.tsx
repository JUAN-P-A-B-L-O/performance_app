import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { TimeSeriesLineChart } from "@/modules/gym/components/charts/TimeSeriesLineChart";

describe("TimeSeriesLineChart", () => {
  it("renders dated points, accessible descriptions, and a line for multiple values", () => {
    const markup = renderToStaticMarkup(
      <TimeSeriesLineChart
        ariaLabel="Waist evolution"
        unit="cm"
        formatValue={(value) => value.toFixed(1)}
        series={[
          {
            name: "Waist",
            color: "#0f766e",
            data: [
              { date: "2026-01-01", label: "Jan 1", value: 82 },
              { date: "2026-02-01", label: "Feb 1", value: 80.5 },
            ],
          },
        ]}
      />
    );

    expect(markup).toContain('role="img"');
    expect(markup).toContain('aria-label="Waist evolution"');
    expect(markup).toContain("<path");
    expect(markup).toContain("Waist: Jan 1, 82.0 cm");
    expect(markup).toContain("Waist: Feb 1, 80.5 cm");
  });

  it("keeps a single measurement visible without drawing a misleading line", () => {
    const markup = renderToStaticMarkup(
      <TimeSeriesLineChart
        ariaLabel="Chest evolution"
        unit="cm"
        formatValue={String}
        series={[
          {
            name: "Chest",
            color: "#2563eb",
            data: [{ date: "2026-01-01", label: "Jan 1", value: 101 }],
          },
        ]}
      />
    );

    expect(markup).toContain("<circle");
    expect(markup).not.toContain("<path");
  });
});
