import type { AppState, ID, PriceEntry, Trip } from "@/lib/types";
import { average, groupBy, sum } from "@/lib/utils";
import {
  getCompletedTrips,
  getLatestPricesByMarket,
  getTripTotals,
  tripDate,
} from "@/features/trips/lib";

export type Period = "month" | "3m" | "all";

export const PERIODS: ReadonlyArray<{ value: Period; label: string }> = [
  { value: "month", label: "This Month" },
  { value: "3m", label: "3 Months" },
  { value: "all", label: "All Time" },
];

const DAY_MS = 864e5;

export function periodStart(period: Period, now: Date): Date | null {
  if (period === "month") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "3m") return new Date(now.getTime() - 90 * DAY_MS);
  return null;
}

export function tripsInPeriod(trips: Trip[], period: Period, now: Date) {
  const start = periodStart(period, now);
  return getCompletedTrips(trips).filter(
    (trip) => !start || tripDate(trip) >= start,
  );
}

/* --------------------------------------------------------------- summary */

export type Summary = {
  tripCount: number;
  totalSpend: number;
  averagePerTrip: number;
  /** Positive = came in under budget overall */
  savedVsBudget: number;
  underBudgetCount: number;
  plannedSpend: number;
  unplannedSpend: number;
};

export function getSummary(trips: Trip[]): Summary {
  const totals = trips.map((trip) => ({ trip, ...getTripTotals(trip) }));
  const totalSpend = sum(totals.map((t) => t.spent));
  const unplannedSpend = sum(totals.map((t) => t.unplanned));
  return {
    tripCount: trips.length,
    totalSpend,
    averagePerTrip: trips.length ? totalSpend / trips.length : 0,
    savedVsBudget: sum(totals.map((t) => t.trip.budget - t.spent)),
    underBudgetCount: totals.filter((t) => t.spent <= t.trip.budget).length,
    plannedSpend: totalSpend - unplannedSpend,
    unplannedSpend,
  };
}

/* ------------------------------------------------------- weekday pricing */

/** Monday-first, matching how shoppers read a week. */
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const WEEKDAYS_LONG = [
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
  "Sundays",
] as const;

const mondayIndex = (date: Date) => (date.getDay() + 6) % 7;

export type WeekdayTrend = {
  /** Average price relative to each product's mean (1 = typical), per weekday */
  days: Array<{ day: (typeof WEEKDAYS)[number]; index: number | null }>;
  cheapestDay: number | null;
  /** How much cheaper the cheapest day is than average, in percent */
  cheapestSavingPct: number;
  /** Weekday indices priced noticeably above average */
  peakDays: number[];
  tripCount: number;
  /** Estimated monthly saving from moving peak-day trips to the cheapest day */
  estimatedMonthlySaving: number;
};

/**
 * Normalises every observed price by its product's mean so different items
 * can be compared, then averages by weekday.
 */
export function getWeekdayTrend(
  prices: PriceEntry[],
  trips: Trip[],
  now: Date,
  lookbackDays = 90,
): WeekdayTrend {
  const start = now.getTime() - lookbackDays * DAY_MS;
  const recent = prices.filter((p) => new Date(p.date).getTime() >= start);

  const meanByProduct = new Map<ID, number>();
  for (const [productId, entries] of Object.entries(
    groupBy(recent, (p) => p.productId),
  )) {
    meanByProduct.set(productId, average(entries.map((e) => e.price)));
  }

  const buckets: number[][] = WEEKDAYS.map(() => []);
  for (const entry of recent) {
    const mean = meanByProduct.get(entry.productId);
    if (!mean) continue;
    buckets[mondayIndex(new Date(entry.date))].push(entry.price / mean);
  }

  const days = WEEKDAYS.map((day, i) => ({
    day,
    index: buckets[i].length ? average(buckets[i]) : null,
  }));

  let cheapestDay: number | null = null;
  days.forEach((d, i) => {
    if (d.index === null) return;
    if (cheapestDay === null || d.index < (days[cheapestDay].index ?? Infinity)) {
      cheapestDay = i;
    }
  });

  const cheapestIndex = cheapestDay === null ? 1 : (days[cheapestDay].index ?? 1);
  const peakDays = days
    .map((d, i) => ({ i, index: d.index }))
    .filter((d) => d.index !== null && d.index > 1.02)
    .map((d) => d.i);

  const recentTrips = getCompletedTrips(trips).filter(
    (trip) => tripDate(trip).getTime() >= start,
  );
  const months = lookbackDays / 30;
  const peakSaving = sum(
    recentTrips
      .filter((trip) => peakDays.includes(mondayIndex(tripDate(trip))))
      .map((trip) => {
        const dayIndex = days[mondayIndex(tripDate(trip))].index ?? 1;
        return getTripTotals(trip).spent * (1 - cheapestIndex / dayIndex);
      }),
  );

  return {
    days,
    cheapestDay,
    cheapestSavingPct: Math.max(0, (1 - cheapestIndex) * 100),
    peakDays,
    tripCount: recentTrips.length,
    estimatedMonthlySaving: Math.round(peakSaving / months / 100) * 100,
  };
}

/* ---------------------------------------------------------------- markets */

export type MarketStat = {
  marketId: ID;
  name: string;
  visits: number;
  share: number;
  spent: number;
  overBudgetRate: number;
  /** Average price relative to the same items elsewhere (1 = typical) */
  priceIndex: number | null;
};

export function getMarketStats(
  state: Pick<AppState, "markets" | "prices">,
  trips: Trip[],
): MarketStat[] {
  const byMarket = groupBy(trips, (trip) => trip.marketId);

  const meanByProduct = new Map<ID, number>();
  for (const [productId, entries] of Object.entries(
    groupBy(state.prices, (p) => p.productId),
  )) {
    meanByProduct.set(productId, average(entries.map((e) => e.price)));
  }

  return Object.entries(byMarket)
    .map(([marketId, marketTrips]) => {
      const totals = marketTrips.map((t) => ({ trip: t, ...getTripTotals(t) }));
      const ratios = state.prices
        .filter((p) => p.marketId === marketId && meanByProduct.get(p.productId))
        .map((p) => p.price / meanByProduct.get(p.productId)!);
      return {
        marketId,
        name: state.markets.find((m) => m.id === marketId)?.name ?? "Unknown market",
        visits: marketTrips.length,
        share: trips.length ? marketTrips.length / trips.length : 0,
        spent: sum(totals.map((t) => t.spent)),
        overBudgetRate:
          totals.filter((t) => t.spent > t.trip.budget).length / marketTrips.length,
        priceIndex: ratios.length ? average(ratios) : null,
      };
    })
    .sort((a, b) => b.visits - a.visits || b.spent - a.spent);
}

export type MarketTag = { label: string; tone: "success" | "danger" };

export function getMarketTag(stat: MarketStat, all: MarketStat[]): MarketTag | null {
  const priced = all.filter((s) => s.priceIndex !== null);
  const cheapest = priced.reduce<MarketStat | null>(
    (best, s) => (!best || s.priceIndex! < best.priceIndex! ? s : best),
    null,
  );
  if (stat.overBudgetRate >= 0.5 && stat.visits >= 2) {
    return { label: "Often over budget", tone: "danger" };
  }
  if (priced.length > 1 && cheapest?.marketId === stat.marketId) {
    return { label: "Lowest prices", tone: "success" };
  }
  return null;
}

/* ------------------------------------------------------------------ items */

export type TopItem = {
  productId: ID;
  timesBought: number;
  spent: number;
  /** Percent change of the latest price vs. ~30 days earlier, or null */
  priceChangePct: number | null;
};

export function getPriceChangePct(
  prices: PriceEntry[],
  productId: ID,
  now: Date,
  windowDays = 30,
): number | null {
  const entries = prices
    .filter((p) => p.productId === productId)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (entries.length < 2) return null;
  const latest = entries[entries.length - 1];
  const cutoff = now.getTime() - windowDays * DAY_MS;
  const before =
    [...entries].reverse().find((e) => new Date(e.date).getTime() <= cutoff) ??
    entries[0];
  if (before === latest || before.price === 0) return null;
  return ((latest.price - before.price) / before.price) * 100;
}

export function getTopItems(
  trips: Trip[],
  prices: PriceEntry[],
  now: Date,
  limit = 5,
): TopItem[] {
  const stats = new Map<ID, { timesBought: number; spent: number }>();
  for (const trip of trips) {
    for (const item of trip.items) {
      if (!item.bought) continue;
      const current = stats.get(item.productId) ?? { timesBought: 0, spent: 0 };
      current.timesBought += 1;
      current.spent += item.quantity * (item.actualPrice ?? item.expectedPrice);
      stats.set(item.productId, current);
    }
  }
  return [...stats.entries()]
    .map(([productId, s]) => ({
      productId,
      ...s,
      priceChangePct: getPriceChangePct(prices, productId, now),
    }))
    .sort((a, b) => b.timesBought - a.timesBought || b.spent - a.spent)
    .slice(0, limit);
}

export type ItemInsight = {
  latestPrice: number | null;
  priceChangePct: number | null;
  /** Weekly average price, oldest first, up to 6 weeks with data */
  weekly: Array<{ label: string; value: number }>;
  bestPrice: { marketId: ID; price: number } | null;
  lastPurchased: Date | null;
};

export function getItemInsight(
  state: Pick<AppState, "prices" | "trips">,
  productId: ID,
  now: Date,
): ItemInsight {
  const entries = state.prices
    .filter((p) => p.productId === productId)
    .sort((a, b) => a.date.localeCompare(b.date));

  // Bucket into weeks counted back from today: 0 = this week.
  const weeks = new Map<number, number[]>();
  for (const entry of entries) {
    const weeksAgo = Math.floor((now.getTime() - new Date(entry.date).getTime()) / (7 * DAY_MS));
    if (weeksAgo > 11) continue;
    weeks.set(weeksAgo, [...(weeks.get(weeksAgo) ?? []), entry.price]);
  }
  const weekly = [...weeks.entries()]
    .sort((a, b) => b[0] - a[0])
    .slice(-6)
    .map(([weeksAgo, values]) => ({
      label: weeksAgo === 0 ? "Now" : `-${weeksAgo}w`,
      value: Math.round(average(values)),
    }));

  let bestPrice: ItemInsight["bestPrice"] = null;
  for (const [marketId, entry] of getLatestPricesByMarket(state.prices, productId)) {
    if (!bestPrice || entry.price < bestPrice.price) {
      bestPrice = { marketId, price: entry.price };
    }
  }

  const lastTrip = getCompletedTrips(state.trips).find((trip) =>
    trip.items.some((item) => item.productId === productId && item.bought),
  );

  return {
    latestPrice: entries.at(-1)?.price ?? null,
    priceChangePct: getPriceChangePct(state.prices, productId, now),
    weekly,
    bestPrice,
    lastPurchased: lastTrip ? tripDate(lastTrip) : null,
  };
}
