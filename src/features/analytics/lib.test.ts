import { describe, expect, it } from "vitest";
import { createSeedState } from "@/store/seed";
import {
  getMarketStats,
  getSummary,
  getTopItems,
  getWeekdayTrend,
  tripsInPeriod,
} from "./lib";

const now = new Date("2026-11-13T12:00:00");
const state = createSeedState(now);

describe("seeded analytics", () => {
  it("only counts completed trips inside the period", () => {
    const all = tripsInPeriod(state.trips, "all", now);
    const month = tripsInPeriod(state.trips, "month", now);
    expect(all.every((t) => t.status === "completed")).toBe(true);
    expect(month.length).toBeGreaterThan(0);
    expect(month.length).toBeLessThan(all.length);
  });

  it("summarises spend so planned + unplanned equals total", () => {
    const summary = getSummary(tripsInPeriod(state.trips, "all", now));
    expect(summary.plannedSpend + summary.unplannedSpend).toBe(summary.totalSpend);
    expect(summary.underBudgetCount).toBeLessThanOrEqual(summary.tripCount);
  });

  it("finds Thursday as the cheapest day in the seed data", () => {
    const trend = getWeekdayTrend(state.prices, state.trips, now);
    expect(trend.cheapestDay).toBe(3); // Mon=0 … Thu=3
    expect(trend.cheapestSavingPct).toBeGreaterThan(0);
  });

  it("ranks markets by visits with shares summing to 1", () => {
    const stats = getMarketStats(state, tripsInPeriod(state.trips, "all", now));
    expect(stats[0].name).toBe("Ariaria Market");
    expect(stats.reduce((t, s) => t + s.share, 0)).toBeCloseTo(1);
  });

  it("orders top items by purchase count", () => {
    const top = getTopItems(tripsInPeriod(state.trips, "all", now), state.prices, now);
    for (let i = 1; i < top.length; i++) {
      expect(top[i - 1].timesBought).toBeGreaterThanOrEqual(top[i].timesBought);
    }
  });
});
