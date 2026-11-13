import type {
  AppState,
  Category,
  CurrencyCode,
  ID,
  Preferences,
  Profile,
  Trip,
  TripDraft,
  TripItem,
} from "@/lib/types";
import { createId } from "@/lib/utils";
import { getActiveTrip, getLatestPrice } from "@/features/trips/lib";
import { getSnapshot, resetState, setState } from "./store";

/**
 * All writes go through these functions. Components never mutate state
 * directly, which keeps the future swap to API calls in one place.
 */

const now = () => new Date().toISOString();

function updateTrip(state: AppState, tripId: ID, fn: (trip: Trip) => Trip) {
  return {
    ...state,
    trips: state.trips.map((trip) => (trip.id === tripId ? fn(trip) : trip)),
  };
}

export type TripInput = {
  marketId: ID;
  budget: number;
  items: Array<Pick<TripItem, "productId" | "quantity" | "expectedPrice">>;
};

function toTripItems(
  items: TripInput["items"],
  existing: TripItem[] = [],
): TripItem[] {
  return items.map((input) => {
    const previous = existing.find((item) => item.productId === input.productId);
    return {
      id: previous?.id ?? createId("item"),
      bought: previous?.bought ?? false,
      actualPrice: previous?.actualPrice,
      planned: previous?.planned ?? true,
      ...input,
    };
  });
}

/* ------------------------------------------------------------------ trips */

export function createTrip(input: TripInput): ID {
  if (getActiveTrip(getSnapshot().trips)) {
    throw new Error("Finish or delete the active trip before planning another.");
  }
  const id = createId("trip");
  setState((state) => ({
    ...state,
    draft: null,
    trips: [
      ...state.trips,
      {
        id,
        marketId: input.marketId,
        budget: input.budget,
        status: "planned",
        items: toTripItems(input.items),
        createdAt: now(),
      },
    ],
  }));
  return id;
}

export function editTrip(tripId: ID, input: TripInput) {
  setState((state) =>
    updateTrip(state, tripId, (trip) => ({
      ...trip,
      marketId: input.marketId,
      budget: input.budget,
      // Unplanned items aren't shown in the planning form, so keep them.
      items: [
        ...toTripItems(input.items, trip.items),
        ...trip.items.filter(
          (item) =>
            !item.planned &&
            !input.items.some((i) => i.productId === item.productId),
        ),
      ],
    })),
  );
}

export function deleteTrip(tripId: ID) {
  setState((state) => ({
    ...state,
    trips: state.trips.filter((trip) => trip.id !== tripId),
  }));
}

export function startShopping(tripId: ID) {
  setState((state) =>
    updateTrip(state, tripId, (trip) => ({
      ...trip,
      status: "shopping",
      startedAt: now(),
    })),
  );
}

export function markItemBought(
  tripId: ID,
  itemId: ID,
  details: { actualPrice: number; quantity: number },
) {
  setState((state) =>
    updateTrip(state, tripId, (trip) => ({
      ...trip,
      items: trip.items.map((item) =>
        item.id === itemId ? { ...item, ...details, bought: true } : item,
      ),
    })),
  );
}

export function unmarkItemBought(tripId: ID, itemId: ID) {
  setState((state) =>
    updateTrip(state, tripId, (trip) => ({
      ...trip,
      items: trip.items
        // Removing an impulse buy from the basket removes it from the trip.
        .filter((item) => item.id !== itemId || item.planned)
        .map((item) =>
          item.id === itemId
            ? { ...item, bought: false, actualPrice: undefined }
            : item,
        ),
    })),
  );
}

export function addUnplannedItem(
  tripId: ID,
  input: { productId: ID; quantity: number; actualPrice: number },
) {
  setState((state) =>
    updateTrip(state, tripId, (trip) => ({
      ...trip,
      items: [
        ...trip.items,
        {
          id: createId("item"),
          productId: input.productId,
          quantity: input.quantity,
          expectedPrice: 0,
          actualPrice: input.actualPrice,
          bought: true,
          planned: false,
        },
      ],
    })),
  );
}

/** Completes the trip and records every purchase into price history. */
export function completeTrip(tripId: ID) {
  setState((state) => {
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return state;
    const completedAt = now();
    const newPrices = trip.items
      .filter((item) => item.bought)
      .map((item) => ({
        id: createId("price"),
        productId: item.productId,
        marketId: trip.marketId,
        price: item.actualPrice ?? item.expectedPrice,
        date: completedAt,
      }));
    return {
      ...updateTrip(state, tripId, (t) => ({
        ...t,
        status: "completed",
        completedAt,
        // Items left in the basket weren't bought; drop them from the record.
        items: t.items.filter((item) => item.bought),
      })),
      prices: [...state.prices, ...newPrices],
    };
  });
}

/**
 * Adds a product to the active trip, or to the new-trip draft when no trip
 * exists. Returns where it went so the caller can route/notify.
 */
export function addToActiveTrip(
  productId: ID,
  options: { price?: number; marketId?: ID } = {},
): "trip" | "draft" {
  const state = getSnapshot();
  const active = getActiveTrip(state.trips);
  const price =
    options.price ??
    getLatestPrice(state.prices, productId, active?.marketId ?? options.marketId) ??
    0;

  if (active) {
    setState((s) =>
      updateTrip(s, active.id, (trip) => {
        const existing = trip.items.find((i) => i.productId === productId);
        if (existing) {
          return {
            ...trip,
            items: trip.items.map((i) =>
              i.id === existing.id
                ? { ...i, quantity: i.quantity + 1, planned: true }
                : i,
            ),
          };
        }
        return {
          ...trip,
          items: [
            ...trip.items,
            {
              id: createId("item"),
              productId,
              quantity: 1,
              expectedPrice: price,
              bought: false,
              planned: true,
            },
          ],
        };
      }),
    );
    return "trip";
  }

  addToDraft(productId, price, options.marketId);
  return "draft";
}

/* ------------------------------------------------------------------ draft */

export function addToDraft(productId: ID, expectedPrice: number, marketId?: ID) {
  setState((state) => {
    const draft: TripDraft = state.draft ?? { items: [] };
    if (draft.items.some((item) => item.productId === productId)) return state;
    return {
      ...state,
      draft: {
        ...draft,
        marketId: draft.marketId ?? marketId,
        items: [...draft.items, { productId, quantity: 1, expectedPrice }],
      },
    };
  });
}

export function saveDraft(draft: TripDraft) {
  setState((state) => ({ ...state, draft }));
}

export function clearDraft() {
  setState((state) => (state.draft ? { ...state, draft: null } : state));
}

/** Seeds a draft from a past trip's planned items at today's prices. */
export function reuseTripAsDraft(tripId: ID) {
  setState((state) => {
    const trip = state.trips.find((t) => t.id === tripId);
    if (!trip) return state;
    return {
      ...state,
      draft: {
        marketId: trip.marketId,
        budget: trip.budget,
        items: trip.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          expectedPrice:
            getLatestPrice(state.prices, item.productId, trip.marketId) ??
            item.actualPrice ??
            item.expectedPrice,
        })),
      },
    };
  });
}

/* ------------------------------------------------------- catalog/markets */

export function addMarket(input: { name: string; area: string }): ID {
  const id = createId("mkt");
  setState((state) => ({
    ...state,
    markets: [...state.markets, { id, name: input.name.trim(), area: input.area.trim() }],
  }));
  return id;
}

/** Returns an existing product with the same name, or creates one. */
export function ensureProduct(input: {
  name: string;
  unit: string;
  category: Category;
}): ID {
  const name = input.name.trim();
  const existing = getSnapshot().products.find(
    (p) => p.name.toLowerCase() === name.toLowerCase() && p.unit === input.unit.trim(),
  );
  if (existing) return existing.id;
  const id = createId("prd");
  setState((state) => ({
    ...state,
    products: [
      ...state.products,
      { id, name, unit: input.unit.trim(), category: input.category },
    ],
  }));
  return id;
}

/* -------------------------------------------------- profile/preferences */

export function updateProfile(profile: Profile) {
  setState((state) => ({ ...state, profile }));
}

export function setPreference<K extends keyof Preferences>(
  key: K,
  value: Preferences[K],
) {
  setState((state) => ({
    ...state,
    preferences: { ...state.preferences, [key]: value },
  }));
}

export function toggleInList(
  key: "favoriteMarketIds" | "stapleProductIds",
  id: ID,
) {
  setState((state) => {
    const list = state.preferences[key];
    return {
      ...state,
      preferences: {
        ...state.preferences,
        [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
      },
    };
  });
}

export function setCurrency(currency: CurrencyCode) {
  setPreference("currency", currency);
}

export function resetDemoData() {
  resetState();
}
