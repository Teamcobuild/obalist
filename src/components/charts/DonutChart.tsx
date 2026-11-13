"use client";

import type { ReactNode } from "react";

export type DonutSlice = { label: string; value: number; color: string };

type DonutChartProps = {
  data: DonutSlice[];
  label: string;
  center?: ReactNode;
  size?: number;
};

const STROKE = 14;
/** 2px surface gap between segments, expressed as an arc length */
const GAP = 2;

export function DonutChart({ data, label, center, size = 132 }: DonutChartProps) {
  const total = data.reduce((t, d) => t + d.value, 0);
  const r = (size - STROKE) / 2;
  const circumference = 2 * Math.PI * r;
  const visible = data.filter((d) => d.value > 0);
  const gap = visible.length > 1 ? GAP : 0;

  const lengths = visible.map((d) => (total ? (d.value / total) * circumference : 0));
  const arcs = visible.map((d, i) => {
    const start = lengths.slice(0, i).reduce((t, l) => t + l, 0);
    return {
      ...d,
      dash: `${Math.max(lengths[i] - gap, 0.5)} ${circumference}`,
      offset: -start,
    };
  });

  return (
    <figure className="relative shrink-0" style={{ width: size, height: size }}>
      <svg
        viewBox={`0 0 ${size} ${size}`}
        width={size}
        height={size}
        role="img"
        aria-label={label}
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--color-subtle)"
          strokeWidth={STROKE}
        />
        {arcs.map((arc) => (
          <circle
            key={arc.label}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={arc.color}
            strokeWidth={STROKE}
            strokeDasharray={arc.dash}
            strokeDashoffset={arc.offset}
          >
            <title>{`${arc.label}: ${Math.round((arc.value / total) * 100)}%`}</title>
          </circle>
        ))}
      </svg>
      {center && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {center}
        </div>
      )}
    </figure>
  );
}

/** Fixed categorical order; validated for CVD separation. Never cycled. */
export const CATEGORICAL = [
  "var(--color-primary-strong)",
  "var(--color-info)",
  "var(--color-warning)",
  "var(--color-accent)",
] as const;
export const OTHER_COLOR = "var(--color-chart-neutral)";
