import type { AppState, Category, ID, Product } from "@/lib/types";
import { getLatestPricesByMarket } from "@/features/trips/lib";

export type MarketPrice = {
  marketId: ID;
  marketName: string;
  price: number;
  tag: "cheapest" | "priciest" | null;
};

export type ProductComparison = {
  product: Product;
  prices: MarketPrice[];
  cheapest: MarketPrice | null;
};

/**
 * Latest price at each market for every product that has been seen in at
 * least two markets (one data point isn't a comparison).
 */
export function compareProducts(
  state: Pick<AppState, "products" | "markets" | "prices">,
  { query = "", category }: { query?: string; category?: Category | "all" } = {},
): ProductComparison[] {
  const q = query.trim().toLowerCase();
  const marketName = new Map(state.markets.map((m) => [m.id, m.name]));

  return state.products
    .filter((p) => !category || category === "all" || p.category === category)
    .filter((p) => !q || p.name.toLowerCase().includes(q))
    .map((product) => {
      const latest = [...getLatestPricesByMarket(state.prices, product.id).values()]
        .map((entry) => ({
          marketId: entry.marketId,
          marketName: marketName.get(entry.marketId) ?? "Unknown market",
          price: entry.price,
        }))
        .sort((a, b) => a.price - b.price);

      const distinct = latest.length > 1 && latest[0].price !== latest.at(-1)!.price;
      const prices: MarketPrice[] = latest.map((entry, i) => ({
        ...entry,
        tag: !distinct
          ? null
          : i === 0
            ? "cheapest"
            : i === latest.length - 1
              ? "priciest"
              : null,
      }));
      return { product, prices, cheapest: prices[0] ?? null };
    })
    .filter((comparison) => comparison.prices.length > 1);
}
