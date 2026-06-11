import styles from "./TimeSeriesLineChart.module.scss";

export type TimeSeriesPoint = {
  date: string;
  label: string;
  value: number;
};

type TimeSeries = {
  name: string;
  color: string;
  data: TimeSeriesPoint[];
};

type TimeSeriesLineChartProps = {
  ariaLabel: string;
  series: TimeSeries[];
  unit: string;
  formatValue: (value: number) => string;
};

const width = 720;
const height = 260;
const padding = {
  top: 20,
  right: 20,
  bottom: 36,
  left: 52,
};

function parseDate(date: string) {
  return new Date(`${date.slice(0, 10)}T00:00:00.000Z`).getTime();
}

function buildPath(
  data: TimeSeriesPoint[],
  xScale: (date: string) => number,
  yScale: (value: number) => number
) {
  return data
    .map((point, index) => {
      const command = index === 0 ? "M" : "L";
      return `${command} ${xScale(point.date)} ${yScale(point.value)}`;
    })
    .join(" ");
}

export function TimeSeriesLineChart({
  ariaLabel,
  series,
  unit,
  formatValue,
}: TimeSeriesLineChartProps) {
  const allPoints = series.flatMap((item) => item.data);
  if (allPoints.length === 0) {
    return null;
  }

  const timestamps = allPoints.map((point) => parseDate(point.date));
  const values = allPoints.map((point) => point.value);
  const minTimestamp = Math.min(...timestamps);
  const maxTimestamp = Math.max(...timestamps);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = Math.max(maxValue - minValue, Math.abs(maxValue) * 0.02, 1);
  const yMin = minValue - valueRange * 0.15;
  const yMax = maxValue + valueRange * 0.15;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const xScale = (date: string) => {
    if (minTimestamp === maxTimestamp) {
      return padding.left + plotWidth / 2;
    }
    return padding.left + ((parseDate(date) - minTimestamp) / (maxTimestamp - minTimestamp)) * plotWidth;
  };

  const yScale = (value: number) => {
    return padding.top + ((yMax - value) / (yMax - yMin)) * plotHeight;
  };

  const gridValues = Array.from({ length: 4 }, (_, index) => {
    return yMin + ((yMax - yMin) / 3) * index;
  }).reverse();
  const firstPoint = [...allPoints].sort((a, b) => a.date.localeCompare(b.date))[0];
  const lastPoint = [...allPoints].sort((a, b) => b.date.localeCompare(a.date))[0];

  return (
    <div className={styles.wrapper}>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
      >
        {gridValues.map((value) => {
          const y = yScale(value);
          return (
            <g key={value}>
              <line
                className={styles.gridLine}
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
              />
              <text className={styles.axisLabel} x={padding.left - 10} y={y + 4} textAnchor="end">
                {formatValue(value)}
              </text>
            </g>
          );
        })}

        {series.map((item) => (
          <g key={item.name}>
            {item.data.length > 1 ? (
              <path
                className={styles.line}
                d={buildPath(item.data, xScale, yScale)}
                stroke={item.color}
              />
            ) : null}
            {item.data.map((point) => (
              <circle
                key={`${item.name}-${point.date}`}
                className={styles.point}
                cx={xScale(point.date)}
                cy={yScale(point.value)}
                r="5"
                fill={item.color}
                tabIndex={0}
              >
                <title>{`${item.name}: ${point.label}, ${formatValue(point.value)} ${unit}`}</title>
              </circle>
            ))}
          </g>
        ))}

        <text className={styles.dateLabel} x={padding.left} y={height - 10}>
          {firstPoint.label}
        </text>
        <text className={styles.dateLabel} x={width - padding.right} y={height - 10} textAnchor="end">
          {lastPoint.label}
        </text>
      </svg>

      {series.length > 1 ? (
        <div className={styles.legend} aria-hidden="true">
          {series.map((item) => (
            <span key={item.name}>
              <i style={{ backgroundColor: item.color }} />
              {item.name}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
