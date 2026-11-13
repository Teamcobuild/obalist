import type {
  AppState,
  Market,
  PriceEntry,
  Product,
  Trip,
  TripItem,
} from "@/lib/types";

/**
 * Demo data so every screen has something to show before a backend exists.
 * Generation is deterministic (seeded PRNG) and relative to `now`, so the
 * history always covers the last ~3 months.
 */

export const STATE_VERSION = 1;

export const SEED_MARKETS: Market[] = [
  { id: "mkt_ariaria", name: "Ariaria Market", area: "Aba" },
  { id: "mkt_shoprite", name: "Shoprite Ikeja", area: "Ikeja" },
  { id: "mkt_kiosk", name: "Neighborhood Kiosk", area: "Nearby" },
];

export const SEED_PRODUCTS: Product[] = [
  { id: "prd_rice", name: "Local Rice", unit: "5kg", category: "grains" },
  { id: "prd_beans", name: "Brown Beans", unit: "paint", category: "grains" },
  { id: "prd_garri", name: "Garri", unit: "paint", category: "grains" },
  { id: "prd_palm_oil", name: "Palm Oil", unit: "1L", category: "oils" },
  { id: "prd_veg_oil", name: "Vegetable Oil", unit: "1L", category: "oils" },
  { id: "prd_tomatoes", name: "Tomatoes", unit: "basket", category: "produce" },
  { id: "prd_onions", name: "Onions", unit: "large", category: "produce" },
  { id: "prd_pepper", name: "Scotch Bonnet", unit: "bag", category: "produce" },
  { id: "prd_plantain", name: "Plantain", unit: "bunch", category: "produce" },
  { id: "prd_yam", name: "Yam", unit: "tuber", category: "produce" },
  { id: "prd_chicken", name: "Chicken", unit: "whole", category: "meat" },
  { id: "prd_beef", name: "Beef", unit: "1kg", category: "meat" },
  { id: "prd_egusi", name: "Egusi", unit: "cup", category: "soup" },
  { id: "prd_ogbono", name: "Ogbono", unit: "cup", category: "soup" },
  { id: "prd_crayfish", name: "Crayfish", unit: "cup", category: "soup" },
  { id: "prd_eggs", name: "Eggs", unit: "crate", category: "others" },
];

const BASE_PRICE: Record<string, number> = {
  prd_rice: 7900,
  prd_beans: 3200,
  prd_garri: 1800,
  prd_palm_oil: 950,
  prd_veg_oil: 1400,
  prd_tomatoes: 620,
  prd_onions: 400,
  prd_pepper: 500,
  prd_plantain: 1500,
  prd_yam: 1200,
  prd_chicken: 3500,
  prd_beef: 4000,
  prd_egusi: 800,
  prd_ogbono: 900,
  prd_crayfish: 700,
  prd_eggs: 2800,
};

const MARKET_FACTOR: Record<string, number> = {
  mkt_ariaria: 0.97,
  mkt_kiosk: 1.01,
  mkt_shoprite: 1.05,
};

/** Indexed by Date#getDay (0 = Sunday). Thursdays are cheapest. */
const WEEKDAY_FACTOR = [1.05, 1.0, 0.99, 0.98, 0.92, 1.04, 1.07];

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const roundTo = (value: number, step: number) =>
  Math.max(step, Math.round(value / step) * step);

export function priceFor(
  productId: string,
  marketId: string,
  date: Date,
  now: Date,
  noise = 0,
) {
  const weeksAgo = (now.getTime() - date.getTime()) / (7 * 864e5);
  const inflation = 1 - weeksAgo * 0.008; // ~0.8% per week
  const value =
    BASE_PRICE[productId] *
    MARKET_FACTOR[marketId] *
    WEEKDAY_FACTOR[date.getDay()] *
    inflation *
    (1 + noise);
  return roundTo(value, 50);
}

/** Visit pattern weighted towards Ariaria. */
const MARKET_ROTATION = [
  "mkt_ariaria",
  "mkt_ariaria",
  "mkt_shoprite",
  "mkt_ariaria",
  "mkt_kiosk",
  "mkt_ariaria",
  "mkt_ariaria",
  "mkt_shoprite",
  "mkt_ariaria",
  "mkt_ariaria",
  "mkt_kiosk",
  "mkt_ariaria",
  "mkt_shoprite",
  "mkt_ariaria",
  "mkt_ariaria",
  "mkt_ariaria",
  "mkt_kiosk",
];

const BASKETS = [
  ["prd_rice", "prd_palm_oil", "prd_tomatoes", "prd_onions", "prd_chicken"],
  ["prd_palm_oil", "prd_egusi", "prd_crayfish", "prd_pepper", "prd_beef"],
  ["prd_rice", "prd_tomatoes", "prd_onions", "prd_plantain", "prd_eggs"],
  ["prd_garri", "prd_ogbono", "prd_palm_oil", "prd_beef"],
  ["prd_rice", "prd_beans", "prd_veg_oil", "prd_tomatoes", "prd_yam"],
];

const IMPULSE = ["prd_plantain", "prd_eggs", "prd_yam", "prd_crayfish"];

export function createSeedState(now: Date): AppState {
  const random = mulberry32(42);
  const trips: Trip[] = [];
  const prices: PriceEntry[] = [];

  MARKET_ROTATION.forEach((marketId, index) => {
    // Spread visits over the last ~95 days, oldest first.
    const daysAgo = 95 - index * 5.5 - Math.floor(random() * 3);
    const date = new Date(now.getTime() - daysAgo * 864e5);
    date.setHours(10 + Math.floor(random() * 6), 0, 0, 0);
    if (date > now) return;

    const basket = BASKETS[index % BASKETS.length];
    const items: TripItem[] = basket.map((productId, i) => {
      const expectedPrice = priceFor(productId, marketId, date, now, 0);
      const actualPrice = priceFor(
        productId,
        marketId,
        date,
        now,
        (random() - 0.45) * 0.08,
      );
      return {
        id: `seed_${index}_${i}`,
        productId,
        quantity: productId === "prd_tomatoes" && random() > 0.5 ? 2 : 1,
        expectedPrice,
        actualPrice,
        bought: true,
        planned: true,
      };
    });

    if (random() > 0.45) {
      const productId = IMPULSE[Math.floor(random() * IMPULSE.length)];
      if (!basket.includes(productId)) {
        items.push({
          id: `seed_${index}_impulse`,
          productId,
          quantity: 1,
          expectedPrice: 0,
          actualPrice: priceFor(productId, marketId, date, now, 0.02),
          bought: true,
          planned: false,
        });
      }
    }

    const expected = items
      .filter((i) => i.planned)
      .reduce((t, i) => t + i.quantity * i.expectedPrice, 0);
    const overBudget = marketId === "mkt_shoprite" || random() > 0.8;
    const budget = roundTo(expected * (overBudget ? 0.97 : 1.1), 500);

    const iso = date.toISOString();
    trips.push({
      id: `trip_seed_${index}`,
      marketId,
      budget,
      status: "completed",
      items,
      createdAt: new Date(date.getTime() - 2 * 864e5).toISOString(),
      startedAt: iso,
      completedAt: iso,
    });

    for (const item of items) {
      prices.push({
        id: `price_${index}_${item.id}`,
        productId: item.productId,
        marketId,
        price: item.actualPrice ?? item.expectedPrice,
        date: iso,
      });
    }
  });

  // A planned trip so the Active List starts populated.
  const activeItems: TripItem[] = [
    "prd_rice",
    "prd_palm_oil",
    "prd_tomatoes",
    "prd_onions",
    "prd_chicken",
  ].map((productId, i) => ({
    id: `active_${i}`,
    productId,
    quantity: 1,
    expectedPrice: priceFor(productId, "mkt_ariaria", now, now),
    bought: false,
    planned: true,
  }));
  const activeExpected = activeItems.reduce((t, i) => t + i.expectedPrice, 0);
  trips.push({
    id: "trip_active",
    marketId: "mkt_ariaria",
    budget: roundTo(activeExpected * 1.12, 1000),
    status: "planned",
    items: activeItems,
    createdAt: now.toISOString(),
  });

  return {
    version: STATE_VERSION,
    profile: { name: "King Designs", email: "king@obalist.app" },
    preferences: {
      favoriteMarketIds: ["mkt_ariaria"],
      stapleProductIds: ["prd_egusi", "prd_ogbono", "prd_rice", "prd_palm_oil"],
      currency: "NGN",
      marketDayReminders: true,
      budgetAlerts: false,
    },
    markets: SEED_MARKETS,
    products: SEED_PRODUCTS,
    prices,
    trips,
    draft: null,
  };
}
