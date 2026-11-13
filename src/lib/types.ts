/**
 * Domain model. Money is stored as whole Naira (integers) in the base
 * currency; formatting/conversion happens at the edge (see lib/format.ts).
 */

export type ID = string;

/** ISO-8601 timestamp, e.g. "2026-11-13T09:30:00.000Z" */
export type ISODate = string;

export const CATEGORIES = [
  "grains",
  "produce",
  "meat",
  "oils",
  "soup",
  "others",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type Market = {
  id: ID;
  name: string;
  area: string;
};

export type Product = {
  id: ID;
  name: string;
  /** Short unit/size label shown next to the name, e.g. "5kg", "1L", "basket" */
  unit: string;
  category: Category;
};

/** One observed price for a product at a market, recorded when a trip completes. */
export type PriceEntry = {
  id: ID;
  productId: ID;
  marketId: ID;
  price: number;
  date: ISODate;
};

export type TripStatus = "planned" | "shopping" | "completed";

export type TripItem = {
  id: ID;
  productId: ID;
  quantity: number;
  /** Expected unit price at planning time */
  expectedPrice: number;
  /** Actual unit price paid; set when the item is bought */
  actualPrice?: number;
  bought: boolean;
  /** false = added during shopping without being planned (impulse buy) */
  planned: boolean;
};

export type Trip = {
  id: ID;
  marketId: ID;
  budget: number;
  status: TripStatus;
  items: TripItem[];
  createdAt: ISODate;
  startedAt?: ISODate;
  completedAt?: ISODate;
};

export type CurrencyCode = "NGN" | "GHS" | "KES" | "USD";

export type Preferences = {
  favoriteMarketIds: ID[];
  stapleProductIds: ID[];
  currency: CurrencyCode;
  marketDayReminders: boolean;
  budgetAlerts: boolean;
};

export type Profile = {
  name: string;
  email: string;
};

/** Items picked before a trip exists (from quick-add chips, analytics, compare). */
export type TripDraft = {
  marketId?: ID;
  budget?: number;
  items: Array<Pick<TripItem, "productId" | "quantity" | "expectedPrice">>;
};

export type AppState = {
  version: number;
  profile: Profile;
  preferences: Preferences;
  markets: Market[];
  products: Product[];
  prices: PriceEntry[];
  trips: Trip[];
  draft: TripDraft | null;
};
