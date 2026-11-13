"use client";

import { Lightbulb } from "@phosphor-icons/react";
import { ColumnChart, type Column } from "@/components/charts/ColumnChart";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { formatPercent, pluralize } from "@/lib/format";
import { useMoney } from "@/store/selectors";
import { WEEKDAYS_LONG, type WeekdayTrend } from "../lib";

const COLORS = {
  cheapest: "var(--color-primary-strong)",
  peak: "var(--color-warning)",
  average: "var(--color-chart-neutral)",
};

type Props = { trend: WeekdayTrend; open: boolean; onClose: () => void };

export function WeeklyTrendSheet({ trend, open, onClose }: Props) {
  const money = useMoney();
  const cheapest = trend.cheapestDay;

  const columns: Column[] = trend.days.map((d, i) => ({
    label: d.day,
    value: d.index === null ? null : Math.round(d.index * 1000) / 10,
    color:
      i === cheapest ? COLORS.cheapest : trend.peakDays.includes(i) ? COLORS.peak : COLORS.average,
    tag: i === cheapest ? formatPercent(-trend.cheapestSavingPct) : undefined,
  }));

  const peakNames = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(
    trend.peakDays.map((i) => WEEKDAYS_LONG[i].replace(/s$/, "")),
  );

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Weekly Price Trends"
      footer={
        <Button variant="ghost" size="lg" fullWidth className="bg-subtle" onClick={onClose}>
          Close
        </Button>
      }
    >
      {cheapest !== null && (
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-lg leading-snug font-bold">
              {WEEKDAYS_LONG[cheapest]} are your cheapest market days.
            </p>
            <p className="mt-1 text-sm leading-6 text-muted">
              Based on your last {pluralize(trend.tripCount, "trip")}, items bought on{" "}
              {WEEKDAYS_LONG[cheapest]} cost about {formatPercent(trend.cheapestSavingPct)} less
              than usual.
            </p>
          </div>

          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft" aria-label="Legend">
            <Legend color={COLORS.cheapest} label="Cheapest" />
            <Legend color={COLORS.peak} label="Peak pricing" />
            <Legend color={COLORS.average} label="Average" />
          </ul>

          <ColumnChart
            data={columns}
            label="Price level by weekday, 100 = your typical price"
            formatValue={(v) => `${v.toFixed(1)} (100 = typical)`}
          />

          {trend.estimatedMonthlySaving > 0 && peakNames && (
            <p className="flex items-start gap-3 rounded-2xl bg-primary-soft p-4 text-sm leading-6 text-ink">
              <Lightbulb size={20} weight="fill" className="mt-0.5 shrink-0 text-primary-strong" />
              <span>
                Try shifting your {peakNames} shopping to {WEEKDAYS_LONG[cheapest]} to save an
                estimated <strong>{money(trend.estimatedMonthlySaving)}</strong> a month.
              </span>
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className="size-2.5 rounded-sm" style={{ background: color }} aria-hidden />
      {label}
    </li>
  );
}
