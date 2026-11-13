"use client";

import {
  CalendarCheck,
  CaretRight,
  ChartLineDown,
  Storefront,
  TrendDown,
  TrendUp,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ScreenSkeleton } from "@/components/layout/ScreenSkeleton";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Chip";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Card, EmptyState, SectionHeading, StatTile } from "@/components/ui/Surface";
import { formatPercent, pluralize } from "@/lib/format";
import type { ID } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StoreGate, useAppState } from "@/store/hooks";
import { useLookups, useMoney, useNow } from "@/store/selectors";
import { ItemInsightSheet } from "./components/ItemInsightSheet";
import { MarketBreakdownSheet } from "./components/MarketBreakdownSheet";
import { WeeklyTrendSheet } from "./components/WeeklyTrendSheet";
import {
  getMarketStats,
  getSummary,
  getTopItems,
  getWeekdayTrend,
  PERIODS,
  tripsInPeriod,
  WEEKDAYS_LONG,
  type Period,
} from "./lib";

export function AnalyticsScreen() {
  return (
    <StoreGate
      fallback={
        <>
          <PageHeader title="Analytics" large />
          <ScreenSkeleton blocks={[170, 110, 100, 260]} />
        </>
      }
    >
      <Analytics />
    </StoreGate>
  );
}

type OpenSheet = { kind: "none" } | { kind: "item"; productId: ID } | { kind: "week" } | { kind: "markets" };

function Analytics() {
  const state = useAppState();
  const money = useMoney();
  const now = useNow();
  const { productLabel } = useLookups();
  const [period, setPeriod] = useState<Period>("month");
  const [sheet, setSheet] = useState<OpenSheet>({ kind: "none" });

  const trips = useMemo(() => tripsInPeriod(state.trips, period, now), [state.trips, period, now]);
  const summary = useMemo(() => getSummary(trips), [trips]);
  const markets = useMemo(() => getMarketStats(state, trips), [state, trips]);
  const topItems = useMemo(() => getTopItems(trips, state.prices, now), [trips, state.prices, now]);
  const trend = useMemo(
    () => getWeekdayTrend(state.prices, state.trips, now),
    [state.prices, state.trips, now],
  );

  const close = () => setSheet({ kind: "none" });
  const plannedShare = summary.totalSpend ? summary.plannedSpend / summary.totalSpend : 1;
  const topMarket = markets[0];

  return (
    <>
      <PageHeader
        title="Analytics"
        large
        actions={
          <SegmentedControl
            label="Time period"
            options={PERIODS}
            value={period}
            onChange={setPeriod}
          />
        }
        className="flex-wrap gap-y-2 py-2"
      />

      <main className="flex flex-col gap-4 px-4">
        {summary.tripCount === 0 ? (
          <Card>
            <EmptyState
              icon={<ChartLineDown size={28} weight="duotone" />}
              title="No completed trips yet"
              description="Finish a trip in this period and your spending insights will show up here."
              action={
                <ButtonLink href="/trip" variant="secondary">
                  Go to Active List
                </ButtonLink>
              }
            />
          </Card>
        ) : (
          <>
            {/* Headline */}
            <Card className="p-5">
              <p className="text-xs font-semibold tracking-wide text-muted uppercase">
                Total spend
              </p>
              <p className="mt-1 text-4xl font-bold tabular-nums">{money(summary.totalSpend)}</p>
              <Badge
                tone={summary.savedVsBudget >= 0 ? "success" : "danger"}
                className="mt-3"
              >
                {summary.savedVsBudget >= 0 ? (
                  <TrendDown size={14} weight="bold" />
                ) : (
                  <TrendUp size={14} weight="bold" />
                )}
                {summary.savedVsBudget >= 0
                  ? `Saved ${money(summary.savedVsBudget)} against your budgets`
                  : `${money(-summary.savedVsBudget)} over your budgets`}
              </Badge>
              <div className="mt-4 flex gap-2">
                <StatTile value={summary.tripCount} label="Trips" />
                <StatTile value={money(summary.averagePerTrip)} label="Avg / trip" />
                <StatTile
                  value={`${summary.underBudgetCount}/${summary.tripCount}`}
                  label="Under budget"
                  tone={summary.underBudgetCount >= summary.tripCount / 2 ? "success" : "danger"}
                />
              </div>
            </Card>

            {/* Insight cards */}
            <div className="grid grid-cols-2 gap-3">
              <InsightCard
                icon={<CalendarCheck size={20} weight="duotone" />}
                eyebrow="Best day to shop"
                title={trend.cheapestDay !== null ? WEEKDAYS_LONG[trend.cheapestDay] : "Not enough data"}
                detail={
                  trend.cheapestDay !== null
                    ? `Prices typically ${formatPercent(trend.cheapestSavingPct)} lower`
                    : "Complete a few more trips"
                }
                onClick={() => setSheet({ kind: "week" })}
                disabled={trend.cheapestDay === null}
              />
              <InsightCard
                icon={<Storefront size={20} weight="duotone" />}
                eyebrow="Most frequented"
                title={topMarket?.name ?? "—"}
                detail={topMarket ? `${pluralize(topMarket.visits, "visit")} this period` : ""}
                onClick={() => setSheet({ kind: "markets" })}
              />
            </div>

            {/* Impulse */}
            <Card>
              <SectionHeading
                action={
                  <Badge tone={summary.unplannedSpend > 0 ? "warning" : "success"}>
                    {money(summary.unplannedSpend)} unplanned
                  </Badge>
                }
              >
                Impulse spend tracker
              </SectionHeading>
              <div
                className="mt-4 flex h-7 w-full gap-0.5 overflow-hidden rounded-lg"
                role="img"
                aria-label={`${Math.round(plannedShare * 100)}% planned, ${Math.round((1 - plannedShare) * 100)}% unplanned`}
              >
                <div
                  className="flex items-center justify-center bg-primary text-xs font-semibold text-white"
                  style={{ width: `${plannedShare * 100}%` }}
                >
                  {plannedShare >= 0.15 && `${Math.round(plannedShare * 100)}%`}
                </div>
                {plannedShare < 1 && (
                  <div
                    className="flex items-center justify-center bg-warning text-xs font-semibold text-ink"
                    style={{ width: `${(1 - plannedShare) * 100}%` }}
                  >
                    {1 - plannedShare >= 0.12 && `${Math.round((1 - plannedShare) * 100)}%`}
                  </div>
                )}
              </div>
              <div className="mt-3 flex gap-4 text-xs text-ink-soft">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" aria-hidden />
                  Planned {money(summary.plannedSpend)}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-warning" aria-hidden />
                  Unplanned {money(summary.unplannedSpend)}
                </span>
              </div>
            </Card>

            {/* Top items */}
            <Card>
              <SectionHeading>Top purchased items</SectionHeading>
              <ol className="mt-2 flex flex-col">
                {topItems.map((item, index) => (
                  <li key={item.productId}>
                    <button
                      type="button"
                      onClick={() => setSheet({ kind: "item", productId: item.productId })}
                      className="flex w-full items-center gap-3 py-3 text-left"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-subtle text-xs font-bold text-ink-soft">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-medium">
                          {productLabel(item.productId)}
                        </span>
                        <span className="block text-xs text-muted">
                          Bought {pluralize(item.timesBought, "time")} · {money(item.spent)}
                        </span>
                      </span>
                      <PriceChange pct={item.priceChangePct} />
                      <CaretRight size={14} className="text-muted" />
                    </button>
                  </li>
                ))}
              </ol>
            </Card>
          </>
        )}
      </main>

      <ItemInsightSheet productId={sheet.kind === "item" ? sheet.productId : null} onClose={close} />
      <WeeklyTrendSheet trend={trend} open={sheet.kind === "week"} onClose={close} />
      <MarketBreakdownSheet stats={markets} open={sheet.kind === "markets"} onClose={close} />
    </>
  );
}

function InsightCard({
  icon,
  eyebrow,
  title,
  detail,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  detail: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex flex-col items-start gap-2 rounded-2xl bg-surface p-4 text-left disabled:opacity-60"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
        {icon}
      </span>
      <span className="text-[11px] font-semibold tracking-wide text-muted uppercase">{eyebrow}</span>
      <span className="text-base leading-tight font-bold">{title}</span>
      <span className="text-xs text-muted">{detail}</span>
    </button>
  );
}

/** Price movement badge; changes under half a percent read as stable. */
function PriceChange({ pct }: { pct: number | null }) {
  if (pct === null) return null;
  if (Math.abs(pct) < 0.5) {
    return <span className="text-xs font-semibold text-muted">Stable</span>;
  }
  const rising = pct > 0;
  return (
    <span
      className={cn(
        "flex items-center gap-1 text-xs font-semibold tabular-nums",
        rising ? "text-danger" : "text-primary-strong",
      )}
    >
      {rising ? <TrendUp size={14} /> : <TrendDown size={14} />}
      {formatPercent(pct, { signed: true })}
    </span>
  );
}
