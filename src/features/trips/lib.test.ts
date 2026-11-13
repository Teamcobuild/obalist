import { describe, expect, it } from "vitest";
import type { PriceEntry, Trip } from "@/lib/types";
import { getActiveTrip, getLatestPrice, getTripTotals } from "./lib";

const trip = (overrides: Partial<Trip> = {}): Trip => ({
  id: "t1",
  marketId: "m1",
  budget: 10000,
  status: "planned",
  createdAt: "2026-11-01T10:00:00.000Z",
  items: [
    { id: "a", productId: "rice", quantity: 1, expectedPrice: 6000, bought: false, planned: true },
    { id: "b", productId: "oil", quantity: 2, expectedPrice: 1000, bought: false, planned: true },
  ],
  ...overrides,
});

describe("getTripTotals", () => {
  it("measures a planned trip against expected spend", () => {
    const totals = getTripTotals(trip());
    expect(totals.expected).toBe(8000);
    expect(totals.spent).toBe(0);
    expect(totals.remaining).toBe(2000);
    expect(totals.budgetUsed).toBeCloseTo(0.8);
  });

  it("measures a shopping trip against actual spend, including impulse buys", () => {
    const t = trip({ status: "shopping" });
    t.items[0] = { ...t.items[0], bought: true, actualPrice: 6500 };
    t.items.push({
      id: "c", productId: "eggs", quantity: 1, expectedPrice: 0,
      actualPrice: 3000, bought: true, planned: false,
    });
    const totals = getTripTotals(t);
    expect(totals.expected).toBe(8000);
    expect(totals.spent).toBe(9500);
    expect(totals.unplanned).toBe(3000);
    expect(totals.remaining).toBe(500);
    expect(totals.boughtCount).toBe(2);
  });
});

describe("getActiveTrip", () => {
  it("ignores completed trips", () => {
    expect(getActiveTrip([trip({ status: "completed" })])).toBeNull();
    expect(getActiveTrip([trip({ status: "shopping" })])?.id).toBe("t1");
  });
});

describe("getLatestPrice", () => {
  const prices: PriceEntry[] = [
    { id: "1", productId: "rice", marketId: "m1", price: 7000, date: "2026-10-01T00:00:00Z" },
    { id: "2", productId: "rice", marketId: "m1", price: 7500, date: "2026-11-01T00:00:00Z" },
    { id: "3", productId: "rice", marketId: "m2", price: 8000, date: "2026-11-05T00:00:00Z" },
  ];

  it("prefers the most recent price at the requested market", () => {
    expect(getLatestPrice(prices, "rice", "m1")).toBe(7500);
  });

  it("falls back to the most recent price anywhere", () => {
    expect(getLatestPrice(prices, "rice", "m3")).toBe(8000);
    expect(getLatestPrice(prices, "rice")).toBe(8000);
  });

  it("returns null for unseen products", () => {
    expect(getLatestPrice(prices, "beans")).toBeNull();
  });
});
