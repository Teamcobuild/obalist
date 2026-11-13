"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Sheet } from "@/components/ui/Sheet";
import { CURRENCIES } from "@/lib/format";
import type { ID, Trip } from "@/lib/types";
import { parseAmount } from "@/lib/utils";
import { addUnplannedItem } from "@/store/actions";
import { useAppState } from "@/store/hooks";
import { useLookups, useMoney } from "@/store/selectors";
import { getLatestPrice } from "../lib";
import { ProductPicker } from "./ProductPicker";

type Props = { trip: Trip; open: boolean; onClose: () => void };

/** Logs an item bought on the spot (counts towards impulse spend). */
export function UnplannedItemSheet({ trip, open, onClose }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Add unplanned item">
      <UnplannedItemForm trip={trip} onDone={onClose} />
    </Sheet>
  );
}

function UnplannedItemForm({ trip, onDone }: { trip: Trip; onDone: () => void }) {
  const { prices, preferences } = useAppState();
  const { productLabel } = useLookups();
  const money = useMoney();
  const [productId, setProductId] = useState<ID | null>(null);
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string>();

  const choose = (id: ID) => {
    setProductId(id);
    const latest = getLatestPrice(prices, id, trip.marketId);
    setPrice(latest ? String(latest) : "");
  };

  const parsed = parseAmount(price);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!productId) return;
    if (parsed === null || parsed <= 0) {
      setError("Enter the price you paid");
      return;
    }
    addUnplannedItem(trip.id, { productId, quantity, actualPrice: parsed });
    onDone();
  };

  if (!productId) {
    return (
      <div className="pt-2">
        <ProductPicker
          onSelect={choose}
          excludeIds={trip.items.map((i) => i.productId)}
          autoFocus
        />
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 pt-2" noValidate>
      <div className="flex items-center justify-between rounded-xl bg-subtle px-4 py-3">
        <span className="text-sm font-semibold">{productLabel(productId)}</span>
        <button
          type="button"
          className="text-sm font-semibold text-primary-strong"
          onClick={() => setProductId(null)}
        >
          Change
        </button>
      </div>
      <TextField
        label="Price paid (per unit)"
        inputMode="numeric"
        leading={CURRENCIES[preferences.currency].symbol}
        value={price}
        autoFocus
        error={error}
        onChange={(e) => {
          setPrice(e.target.value);
          setError(undefined);
        }}
      />
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink-soft">Quantity</span>
        <QuantityStepper value={quantity} onChange={setQuantity} label="Quantity" />
      </div>
      <Button type="submit" size="lg" fullWidth>
        Add {money((parsed ?? 0) * quantity)} to basket
      </Button>
    </form>
  );
}
