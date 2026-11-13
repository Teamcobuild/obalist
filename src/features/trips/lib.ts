import type { ID, PriceEntry, Trip, TripItem } from "@/lib/types";
import { sum } from "@/lib/utils";

export const itemExpectedTotal = (item: TripItem) =>
  item.quantity * item.expectedPrice;

export const itemActualTotal = (item: TripItem) =>
  item.bought ? item.quantity * (item.actualPrice ?? item.expectedPrice) : 0;

export type TripTotals = {
  itemCount: number;
  boughtCount: number;
  /** Sum of planned items at their expected price */
  expected: number;
  /** Sum of everything bought, planned or not */
  spent: number;
  /** Sum of unplanned (impulse) purchases */
  unplanned: number;
  /** Budget left: against expected while planning, against spend once shopping starts */
  remaining: number;
  /** 0..n share of budget used by the headline figure (expected or spent) */
  budgetUsed: number;
};

export function getTripTotals(trip: Trip): TripTotals {
  const plannedItems = trip.items.filter((item) => item.planned);
  const expected = sum(plannedItems.map(itemExpectedTotal));
  const spent = sum(trip.items.map(itemActualTotal));
  const unplanned = sum(
    trip.items.filter((item) => !item.planned).map(itemActualTotal),
  );
  const headline = trip.status === "planned" ? expected : spent;

  return {
    itemCount: trip.items.length,
    boughtCount: trip.items.filter((item) => item.bought).length,
    expected,
    spent,
    unplanned,
    remaining: trip.budget - headline,
    budgetUsed: trip.budget > 0 ? headline / trip.budget : 0,
  };
}

export function getActiveTrip(trips: Trip[]) {
  return trips.find((trip) => trip.status !== "completed") ?? null;
}

export function getCompletedTrips(trips: Trip[]) {
  return trips
    .filter((trip) => trip.status === "completed")
    .sort((a, b) => tripDate(b).getTime() - tripDate(a).getTime());
}

/** The date a trip "happened": completion for finished trips, otherwise creation. */
export function tripDate(trip: Trip) {
  return new Date(trip.completedAt ?? trip.startedAt ?? trip.createdAt);
}

/**
 * Most recent known price for a product. Prefers the given market and falls
 * back to any market when there is no history there.
 */
export function getLatestPrice(
  prices: PriceEntry[],
  productId: ID,
  marketId?: ID,
): number | null {
  let best: PriceEntry | null = null;
  let bestAnywhere: PriceEntry | null = null;
  for (const entry of prices) {
    if (entry.productId !== productId) continue;
    if (!bestAnywhere || entry.date > bestAnywhere.date) bestAnywhere = entry;
    if (marketId && entry.marketId === marketId) {
      if (!best || entry.date > best.date) best = entry;
    }
  }
  return (best ?? bestAnywhere)?.price ?? null;
}

/** Latest price per market for one product. */
export function getLatestPricesByMarket(prices: PriceEntry[], productId: ID) {
  const latest = new Map<ID, PriceEntry>();
  for (const entry of prices) {
    if (entry.productId !== productId) continue;
    const current = latest.get(entry.marketId);
    if (!current || entry.date > current.date) latest.set(entry.marketId, entry);
  }
  return latest;
}
