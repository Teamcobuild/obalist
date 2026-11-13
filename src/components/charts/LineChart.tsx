"use client";

import { useId, useState } from "react";

export type LinePoint = { label: string; value: number };

type LineChartProps = {
  data: LinePoint[];
  formatValue: (value: number) => string;
  formatTick?: (value: number) => string;
  /** Accessible summary of what the chart shows */
  label: string;
  color?: string;
  height?: number;
};

const W = 320;
const PAD = { top: 12, right: 12, bottom: 24, left: 40 };

function niceTicks(min: number, max: number, count = 4) {
  const span = max - min || max || 1;
  const rawStep = span / count;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step =
    [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= rawStep) ??
    rawStep;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.001; v += step) ticks.push(v);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

/**
 * Single-series line with a 10% area wash, 2px stroke, ringed markers, a
 * crosshair + tooltip on hover/touch, and a visually hidden data table.
 */
export function LineChart({
  data,
  formatValue,
  formatTick = formatValue,
  label,
  color = "var(--color-danger)",
  height = 180,
}: LineChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const gradientId = useId();

  if (data.length === 0) return null;

  const values = data.map((d) => d.value);
  const ticks = niceTicks(Math.min(...values) * 0.95, Math.max(...values));
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const innerW = W - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;

  const x = (i: number) =>
    PAD.left + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
  const y = (v: number) => PAD.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;

  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L${x(data.length - 1)},${PAD.top + innerH} L${x(0)},${PAD.top + innerH} Z`;

  const onPointer = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const relative = (event.clientX - rect.left) / rect.width;
    const index = Math.round(relative * (data.length - 1));
    setActive(Math.min(Math.max(index, 0), data.length - 1));
  };

  const activePoint = active !== null ? data[active] : null;

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${W} ${height}`}
        className="h-auto w-full touch-pan-y overflow-visible"
        role="img"
        aria-label={label}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.12} />
            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              stroke="var(--color-chart-grid)"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 8}
              y={y(tick)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-muted text-[10px]"
            >
              {formatTick(tick)}
            </text>
          </g>
        ))}

        {data.map((d, i) => (
          <text
            key={d.label}
            x={x(i)}
            y={height - 6}
            textAnchor="middle"
            className="fill-muted text-[10px]"
          >
            {d.label}
          </text>
        ))}

        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {active !== null && (
          <line
            x1={x(active)}
            x2={x(active)}
            y1={PAD.top}
            y2={PAD.top + innerH}
            stroke="var(--color-chart-neutral)"
            strokeWidth={1}
          />
        )}

        {data.map((d, i) => (
          <circle
            key={d.label}
            cx={x(i)}
            cy={y(d.value)}
            r={i === active || i === data.length - 1 ? 5 : 4}
            fill={color}
            stroke="var(--color-surface)"
            strokeWidth={2}
          />
        ))}

        <rect
          x={PAD.left - 10}
          y={0}
          width={innerW + 20}
          height={height}
          fill="transparent"
          onPointerMove={onPointer}
          onPointerDown={onPointer}
          onPointerLeave={() => setActive(null)}
        />
      </svg>

      {activePoint && active !== null && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white"
          style={{ left: `${(x(active) / W) * 100}%` }}
        >
          <span className="text-white/70">{activePoint.label} · </span>
          <span className="font-semibold">{formatValue(activePoint.value)}</span>
        </div>
      )}

      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <th scope="row">{d.label}</th>
              <td>{formatValue(d.value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
