"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Sheet } from "@/components/ui/Sheet";
import { CURRENCIES } from "@/lib/format";
import type { Trip, TripItem } from "@/lib/types";
import { parseAmount } from "@/lib/utils";
import { markItemBought, unmarkItemBought } from "@/store/actions";
import { useAppState } from "@/store/hooks";
import { useLookups, useMoney } from "@/store/selectors";

type Props = {
  trip: Trip;
  item: TripItem | null;
  onClose: () => void;
};

/** Records what was actually paid for an item while shopping. */
export function ItemPriceSheet({ trip, item, onClose }: Props) {
  const { productLabel } = useLookups();
  return (
    <Sheet
      open={item !== null}
      onClose={onClose}
      title={item ? productLabel(item.productId) : "Item"}
    >
      {item && <ItemPriceForm key={item.id} trip={trip} item={item} onDone={onClose} />}
    </Sheet>
  );
}

function ItemPriceForm({
  trip,
  item,
  onDone,
}: {
  trip: Trip;
  item: TripItem;
  onDone: () => void;
}) {
  const money = useMoney();
  const { currency } = useAppState().preferences;
  const [price, setPrice] = useState(
    String(item.actualPrice ?? item.expectedPrice ?? ""),
  );
  const [quantity, setQuantity] = useState(item.quantity);
  const [error, setError] = useState<string>();

  const parsed = parseAmount(price);
  const diff = parsed !== null && item.expectedPrice ? parsed - item.expectedPrice : 0;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (parsed === null || parsed <= 0) {
      setError("Enter the price you paid");
      return;
    }
    markItemBought(trip.id, item.id, { actualPrice: parsed, quantity });
    onDone();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-5 pt-2" noValidate>
      {item.expectedPrice > 0 && (
        <p className="text-sm text-muted">
          You planned {money(item.expectedPrice)} per unit.
        </p>
      )}
      <TextField
        label="Price paid (per unit)"
        inputMode="numeric"
        leading={CURRENCIES[currency].symbol}
        value={price}
        autoFocus
        error={error}
        onChange={(e) => {
          setPrice(e.target.value);
          setError(undefined);
        }}
        hint={
          diff > 0
            ? `${money(diff)} more than planned`
            : diff < 0
              ? `${money(-diff)} less than planned`
              : undefined
        }
      />
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-ink-soft">Quantity</span>
        <QuantityStepper value={quantity} onChange={setQuantity} label="Quantity" />
      </div>
      <div className="flex items-center justify-between rounded-xl bg-subtle px-4 py-3">
        <span className="text-sm text-muted">Total</span>
        <span className="text-lg font-bold tabular-nums">
          {money((parsed ?? 0) * quantity)}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <Button type="submit" size="lg" fullWidth>
          {item.bought ? "Update price" : "Add to basket"}
        </Button>
        {item.bought && (
          <Button
            variant="ghost"
            fullWidth
            onClick={() => {
              unmarkItemBought(trip.id, item.id);
              onDone();
            }}
          >
            Remove from basket
          </Button>
        )}
      </div>
    </form>
  );
}
