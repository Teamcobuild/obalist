"use client";

import {
  CATEGORICAL,
  DonutChart,
  OTHER_COLOR,
  type DonutSlice,
} from "@/components/charts/DonutChart";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { pluralize } from "@/lib/format";
import { sum } from "@/lib/utils";
import { useMoney } from "@/store/selectors";
import { getMarketTag, type MarketStat } from "../lib";

type Props = { stats: MarketStat[]; open: boolean; onClose: () => void };

/** Up to 4 named markets keep their colour; the rest fold into "Other". */
function toSlices(stats: MarketStat[]) {
  const named = stats.slice(0, CATEGORICAL.length);
  const rest = stats.slice(CATEGORICAL.length);
  const slices: DonutSlice[] = named.map((s, i) => ({
    label: s.name,
    value: s.visits,
    color: CATEGORICAL[i],
  }));
  if (rest.length) {
    slices.push({ label: "Other", value: sum(rest.map((s) => s.visits)), color: OTHER_COLOR });
  }
  return slices;
}

export function MarketBreakdownSheet({ stats, open, onClose }: Props) {
  const money = useMoney();
  const slices = toSlices(stats);
  const totalVisits = sum(stats.map((s) => s.visits));

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Market Breakdown"
      footer={
        <ButtonLink href="/compare" size="lg" fullWidth onClick={onClose}>
          Compare Market Prices
        </ButtonLink>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-5 rounded-2xl bg-subtle/50 p-4">
          <DonutChart
            data={slices}
            label="Share of visits by market"
            center={
              <>
                <span className="text-2xl font-bold tabular-nums">{totalVisits}</span>
                <span className="text-xs text-muted">visits</span>
              </>
            }
          />
          <ul className="flex min-w-0 flex-1 flex-col gap-2 text-sm" aria-label="Legend">
            {slices.map((slice) => (
              <li key={slice.label} className="flex items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: slice.color }} aria-hidden />
                <span className="min-w-0 flex-1 truncate text-ink-soft">{slice.label}</span>
                <span className="font-semibold tabular-nums">
                  {Math.round((slice.value / totalVisits) * 100)}%
                </span>
              </li>
            ))}
          </ul>
        </div>

        <ol className="flex flex-col">
          {stats.map((stat, index) => {
            const tag = getMarketTag(stat, stats);
            return (
              <li key={stat.marketId} className="flex items-start gap-3 py-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-subtle text-xs font-bold text-ink-soft">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{stat.name}</p>
                  <p className="text-xs text-muted">
                    {pluralize(stat.visits, "visit")} · {money(stat.spent)} total spent
                  </p>
                </div>
                {tag && <Badge tone={tag.tone}>{tag.label}</Badge>}
              </li>
            );
          })}
        </ol>
      </div>
    </Sheet>
  );
}
