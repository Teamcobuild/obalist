"use client";

import { Plus, Star, X } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { TextField } from "@/components/ui/Field";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { SectionHeading } from "@/components/ui/Surface";
import { CURRENCIES } from "@/lib/format";
import type { ID, TripDraft } from "@/lib/types";
import { cn, parseAmount, sum } from "@/lib/utils";
import { addMarket, type TripInput } from "@/store/actions";
import { useAppState } from "@/store/hooks";
import { useLookups, useMoney } from "@/store/selectors";
import { getLatestPrice } from "../lib";
import { ProductPicker } from "./ProductPicker";

type FormItem = { productId: ID; quantity: number; price: string; touched: boolean };

type Errors = Partial<Record<"market" | "budget" | "items", string>> & {
  prices?: Set<ID>;
};

type TripFormProps = {
  initial: TripDraft;
  submitLabel: string;
  onSubmit: (input: TripInput) => void;
  /** Called on every change, e.g. to persist a draft */
  onChange?: (draft: TripDraft) => void;
};

export function TripForm({ initial, submitLabel, onSubmit, onChange }: TripFormProps) {
  const { markets, prices, preferences } = useAppState();
  const { productLabel } = useLookups();
  const money = useMoney();
  const symbol = CURRENCIES[preferences.currency].symbol;

  const [marketId, setMarketId] = useState<ID | undefined>(
    initial.marketId ?? preferences.favoriteMarketIds[0],
  );
  const [budget, setBudget] = useState(initial.budget ? String(initial.budget) : "");
  const [items, setItems] = useState<FormItem[]>(() =>
    initial.items.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      price: item.expectedPrice ? String(item.expectedPrice) : "",
      touched: item.expectedPrice > 0,
    })),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [addingMarket, setAddingMarket] = useState(false);
  const [newMarket, setNewMarket] = useState({ name: "", area: "" });

  const sortedMarkets = useMemo(
    () =>
      [...markets].sort(
        (a, b) =>
          Number(preferences.favoriteMarketIds.includes(b.id)) -
          Number(preferences.favoriteMarketIds.includes(a.id)),
      ),
    [markets, preferences.favoriteMarketIds],
  );

  const expected = sum(items.map((i) => (parseAmount(i.price) ?? 0) * i.quantity));
  const budgetValue = parseAmount(budget) ?? 0;
  const overBy = budgetValue > 0 ? expected - budgetValue : 0;

  // Persist work-in-progress (drafts survive navigation and reloads).
  useEffect(() => {
    onChange?.({
      marketId,
      budget: parseAmount(budget) ?? undefined,
      items: items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        expectedPrice: parseAmount(i.price) ?? 0,
      })),
    });
  }, [marketId, budget, items, onChange]);

  const priceFor = (productId: ID, market?: ID) =>
    getLatestPrice(prices, productId, market) ?? null;

  const selectMarket = (id: ID) => {
    setMarketId(id);
    setErrors((e) => ({ ...e, market: undefined }));
    // Refresh suggested prices the user hasn't typed themselves.
    setItems((current) =>
      current.map((item) => {
        if (item.touched) return item;
        const suggested = priceFor(item.productId, id);
        return suggested ? { ...item, price: String(suggested) } : item;
      }),
    );
  };

  const addItem = (productId: ID) => {
    if (items.some((i) => i.productId === productId)) return;
    const suggested = priceFor(productId, marketId);
    setItems((current) => [
      ...current,
      {
        productId,
        quantity: 1,
        price: suggested ? String(suggested) : "",
        touched: false,
      },
    ]);
    setErrors((e) => ({ ...e, items: undefined }));
  };

  const updateItem = (productId: ID, patch: Partial<FormItem>) =>
    setItems((current) =>
      current.map((i) => (i.productId === productId ? { ...i, ...patch } : i)),
    );

  const saveNewMarket = () => {
    if (!newMarket.name.trim()) return;
    const id = addMarket(newMarket);
    selectMarket(id);
    setAddingMarket(false);
    setNewMarket({ name: "", area: "" });
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next: Errors = {};
    if (!marketId) next.market = "Choose where you're shopping";
    if (!budgetValue || budgetValue <= 0) next.budget = "Set a budget for this trip";
    if (items.length === 0) next.items = "Add at least one item";
    const badPrices = new Set(
      items.filter((i) => !(parseAmount(i.price)! > 0)).map((i) => i.productId),
    );
    if (badPrices.size) {
      next.prices = badPrices;
      next.items ??= "Add an expected price for each item";
    }
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    onSubmit({
      marketId: marketId!,
      budget: budgetValue,
      items: items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        expectedPrice: parseAmount(i.price)!,
      })),
    });
  };

  const staples = preferences.stapleProductIds.filter(
    (id) => !items.some((i) => i.productId === id),
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 px-4 pb-32">
      {/* Market */}
      <section className="rounded-2xl bg-surface p-4" aria-labelledby="market-heading">
        <SectionHeading>
          <span id="market-heading">Where are you shopping?</span>
        </SectionHeading>
        <div role="radiogroup" aria-labelledby="market-heading" className="mt-3 flex flex-wrap gap-2">
          {sortedMarkets.map((market) => (
            <Chip
              key={market.id}
              role="radio"
              aria-checked={market.id === marketId}
              selected={market.id === marketId}
              className={market.id === marketId ? undefined : "bg-subtle"}
              onClick={() => selectMarket(market.id)}
            >
              {preferences.favoriteMarketIds.includes(market.id) && (
                <Star size={12} weight="fill" aria-label="Favourite" />
              )}
              {market.name}
            </Chip>
          ))}
          <Chip className="bg-subtle" onClick={() => setAddingMarket((v) => !v)}>
            <Plus size={12} weight="bold" /> New market
          </Chip>
        </div>
        {addingMarket && (
          <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-subtle/60 p-3">
            <TextField
              label="Market name"
              placeholder="e.g. Balogun Market"
              value={newMarket.name}
              autoFocus
              onChange={(e) => setNewMarket((m) => ({ ...m, name: e.target.value }))}
            />
            <TextField
              label="Area (optional)"
              placeholder="e.g. Lagos Island"
              value={newMarket.area}
              onChange={(e) => setNewMarket((m) => ({ ...m, area: e.target.value }))}
            />
            <Button onClick={saveNewMarket} disabled={!newMarket.name.trim()}>
              Add market
            </Button>
          </div>
        )}
        {errors.market && (
          <p className="mt-2 text-xs font-medium text-danger" role="alert">
            {errors.market}
          </p>
        )}
      </section>

      {/* Budget */}
      <section className="rounded-2xl bg-surface p-4">
        <TextField
          label="Budget for this trip"
          inputMode="numeric"
          placeholder="0"
          leading={symbol}
          value={budget}
          error={errors.budget}
          onChange={(e) => {
            setBudget(e.target.value);
            setErrors((er) => ({ ...er, budget: undefined }));
          }}
        />
      </section>

      {/* Items */}
      <section className="rounded-2xl bg-surface p-4" aria-labelledby="list-heading">
        <SectionHeading>
          <span id="list-heading">Shopping list</span>
        </SectionHeading>

        {items.length > 0 && (
          <ul className="mt-2 flex flex-col">
            {items.map((item) => {
              const priceError = errors.prices?.has(item.productId);
              return (
                <li key={item.productId} className="flex flex-col gap-2 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 truncate text-[15px] font-medium">
                      {productLabel(item.productId)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Remove ${productLabel(item.productId)}`}
                      onClick={() =>
                        setItems((current) => current.filter((i) => i.productId !== item.productId))
                      }
                      className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-subtle"
                    >
                      <X size={14} weight="bold" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <QuantityStepper
                      value={item.quantity}
                      onChange={(quantity) => updateItem(item.productId, { quantity })}
                      label={`Quantity of ${productLabel(item.productId)}`}
                    />
                    <label className="relative flex-1">
                      <span className="sr-only">Expected price per unit</span>
                      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted">
                        {symbol}
                      </span>
                      <input
                        inputMode="numeric"
                        placeholder="Price"
                        value={item.price}
                        aria-invalid={priceError || undefined}
                        onChange={(e) =>
                          updateItem(item.productId, { price: e.target.value, touched: true })
                        }
                        className={cn(
                          "h-9 w-full rounded-full bg-subtle pr-3 pl-8 text-sm font-semibold outline-none tabular-nums",
                          priceError && "bg-danger-soft",
                        )}
                      />
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-3">
          <ProductPicker onSelect={addItem} excludeIds={items.map((i) => i.productId)} />
        </div>

        {staples.length > 0 && (
          <div className="mt-4">
            <p className="text-xs text-muted">Your staples</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {staples.map((id) => (
                <Chip key={id} className="bg-primary-soft text-primary-strong" onClick={() => addItem(id)}>
                  <Plus size={12} weight="bold" />
                  {productLabel(id)}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {errors.items && (
          <p className="mt-3 text-xs font-medium text-danger" role="alert">
            {errors.items}
          </p>
        )}
      </section>

      {/* Totals + submit */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-20 bg-surface px-4 pt-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">Expected total</span>
          <span className="font-bold tabular-nums">
            {money(expected)}
            {budgetValue > 0 && (
              <span className="font-normal text-muted"> / {money(budgetValue)}</span>
            )}
          </span>
        </div>
        {overBy > 0 && (
          <p className="mt-1 text-xs font-medium text-danger">
            {money(overBy)} over budget. Trim the list or raise the budget.
          </p>
        )}
        <Button type="submit" size="lg" fullWidth className="mt-3 mb-3">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
