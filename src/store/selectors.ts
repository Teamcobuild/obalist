"use client";

import { useMemo, useState } from "react";
import { formatMoney } from "@/lib/format";
import type { ID, Market, Product } from "@/lib/types";
import { getActiveTrip } from "@/features/trips/lib";
import { useAppState } from "./hooks";

/** Stable id → entity lookups for rendering names. */
export function useLookups() {
  const { products, markets } = useAppState();
  return useMemo(() => {
    const productMap = new Map<ID, Product>(products.map((p) => [p.id, p]));
    const marketMap = new Map<ID, Market>(markets.map((m) => [m.id, m]));
    return {
      product: (id: ID) => productMap.get(id),
      market: (id: ID) => marketMap.get(id),
      productLabel: (id: ID) => {
        const p = productMap.get(id);
        return p ? `${p.name} (${p.unit})` : "Unknown item";
      },
      marketName: (id: ID) => marketMap.get(id)?.name ?? "Unknown market",
    };
  }, [products, markets]);
}

export function useActiveTrip() {
  const { trips } = useAppState();
  return useMemo(() => getActiveTrip(trips), [trips]);
}

/** Currency formatter bound to the user's preference. */
export function useMoney() {
  const { currency } = useAppState().preferences;
  return useMemo(
    () => (amount: number) => formatMoney(amount, currency),
    [currency],
  );
}

/** The time the screen mounted. Keeps renders pure and consistent. */
export function useNow() {
  const [now] = useState(() => new Date());
  return now;
}
