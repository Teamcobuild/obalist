import { describe, expect, it } from "vitest";
import { createSeedState } from "@/store/seed";
import { compareProducts } from "./lib";

const state = createSeedState(new Date("2026-11-13T12:00:00"));

describe("compareProducts", () => {
  it("sorts each product's markets cheapest first and tags the extremes", () => {
    for (const { prices, cheapest } of compareProducts(state)) {
      expect(prices.length).toBeGreaterThan(1);
      expect(cheapest).toBe(prices[0]);
      for (let i = 1; i < prices.length; i++) {
        expect(prices[i - 1].price).toBeLessThanOrEqual(prices[i].price);
      }
    }
  });

  it("filters by category and search query", () => {
    expect(compareProducts(state, { category: "oils" }).every((c) => c.product.category === "oils")).toBe(true);
    const rice = compareProducts(state, { query: "rice" });
    expect(rice.map((c) => c.product.name)).toEqual(["Local Rice"]);
  });
});
