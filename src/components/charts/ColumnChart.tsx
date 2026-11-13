"use client";

import { useState } from "react";

export type Column = {
  label: string;
  /** null = no data for this slot; rendered as an empty stub */
  value: number | null;
  color: string;
  /** Optional short tag drawn above the column, e.g. "-8%" */
  tag?: string;
};

type ColumnChartProps = {
  data: Column[];
  formatValue: (value: number) => string;
  label: string;
  height?: number;
};

const W = 320;
const PAD = { top: 22, bottom: 22 };
const MAX_BAR = 24;
const RADIUS = 4;

/** Column path with a 4px rounded data-end and a square baseline. */
function columnPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(RADIUS, h, w / 2);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

export function ColumnChart({
  data,
  formatValue,
  label,
  height = 170,
}: ColumnChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const values = data.map((d) => d.value ?? 0);
  const max = Math.max(...values, 0) || 1;
  const min = Math.min(...values.filter((v) => v > 0), max);
  // Start the axis a little below the minimum so differences are visible,
  // while never letting a bar disappear.
  const floor = Math.max(0, min - (max - min) * 1.5);
  const innerH = height - PAD.top - PAD.bottom;
  const slot = W / data.length;
  const barW = Math.min(MAX_BAR, slot - 8);
  const baseline = PAD.top + innerH;

  const activeColumn = active !== null ? data[active] : null;

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={label}
      >
        <line
          x1={0}
          x2={W}
          y1={baseline}
          y2={baseline}
          stroke="var(--color-chart-grid)"
          strokeWidth={1}
        />
        {data.map((d, i) => {
          const cx = slot * i + slot / 2;
          const h =
            d.value === null
              ? 3
              : Math.max(6, ((d.value - floor) / (max - floor)) * innerH);
          const top = baseline - h;
          return (
            <g key={d.label}>
              <path
                d={columnPath(cx - barW / 2, top, barW, h)}
                fill={d.value === null ? "var(--color-chart-grid)" : d.color}
                opacity={active === null || active === i ? 1 : 0.55}
              />
              {d.tag && (
                <text
                  x={cx}
                  y={top - 6}
                  textAnchor="middle"
                  className="fill-ink text-[10px] font-semibold"
                >
                  {d.tag}
                </text>
              )}
              <text
                x={cx}
                y={height - 6}
                textAnchor="middle"
                className="fill-muted text-[10px]"
              >
                {d.label}
              </text>
              {/* Hit target taller and wider than the mark */}
              <rect
                x={slot * i}
                y={0}
                width={slot}
                height={height}
                fill="transparent"
                onPointerEnter={() => setActive(i)}
                onPointerDown={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
              />
            </g>
          );
        })}
      </svg>

      {activeColumn && active !== null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white"
          style={{ left: `${((active + 0.5) / data.length) * 100}%` }}
        >
          <span className="text-white/70">{activeColumn.label} · </span>
          <span className="font-semibold">
            {activeColumn.value === null ? "No trips" : formatValue(activeColumn.value)}
          </span>
        </div>
      )}

      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{d.value === null ? "No data" : formatValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
