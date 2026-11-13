"use client";

import { MagnifyingGlass, Plus, Scales } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ScreenSkeleton } from "@/components/layout/ScreenSkeleton";
import { Badge, Chip } from "@/components/ui/Chip";
import { TextField } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/Surface";
import { toast } from "@/components/ui/Toaster";
import { CATEGORY_LABELS } from "@/lib/categories";
import { pluralize } from "@/lib/format";
import { CATEGORIES, type Category } from "@/lib/types";
import { cn } from "@/lib/utils";
import { addToActiveTrip } from "@/store/actions";
import { StoreGate, useAppState } from "@/store/hooks";
import { useMoney } from "@/store/selectors";
import { compareProducts, type ProductComparison } from "./lib";

export function CompareScreen() {
  return (
    <StoreGate
      fallback={
        <>
          <PageHeader title="Compare Prices" back="/analytics" />
          <ScreenSkeleton blocks={[48, 180, 180]} />
        </>
      }
    >
      <Compare />
    </StoreGate>
  );
}

function Compare() {
  const state = useAppState();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");
  const deferredQuery = useDeferredValue(query);

  const comparisons = useMemo(
    () => compareProducts(state, { query: deferredQuery, category }),
    [state, deferredQuery, category],
  );
  const marketCount = new Set(comparisons.flatMap((c) => c.prices.map((p) => p.marketId))).size;

  return (
    <>
      <PageHeader title="Compare Prices" back="/analytics" />
      <main className="flex flex-col gap-4 px-4 pb-8">
        <TextField
          label="Search your items"
          hideLabel
          type="search"
          placeholder="Search your items…"
          leading={<MagnifyingGlass size={18} />}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="[&_input]:bg-surface"
        />

        <div
          className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
          role="radiogroup"
          aria-label="Category"
        >
          {(["all", ...CATEGORIES] as const).map((c) => (
            <Chip
              key={c}
              role="radio"
              aria-checked={category === c}
              selected={category === c}
              onClick={() => setCategory(c)}
            >
              {c === "all" ? "All" : CATEGORY_LABELS[c]}
            </Chip>
          ))}
        </div>

        {comparisons.length === 0 ? (
          <EmptyState
            icon={<Scales size={28} weight="duotone" />}
            title="Nothing to compare"
            description={
              query
                ? `No items matching “${query}” have prices from more than one market yet.`
                : "Shop the same items at different markets to compare their prices here."
            }
          />
        ) : (
          <>
            <p className="text-xs text-muted">
              {pluralize(comparisons.length, "item")} compared across{" "}
              {pluralize(marketCount, "market")}
            </p>
            <ul className="flex flex-col gap-3">
              {comparisons.map((comparison) => (
                <ComparisonCard key={comparison.product.id} comparison={comparison} />
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}

function ComparisonCard({ comparison }: { comparison: ProductComparison }) {
  const router = useRouter();
  const money = useMoney();
  const { product, prices, cheapest } = comparison;

  const addCheapest = () => {
    if (!cheapest) return;
    const target = addToActiveTrip(product.id, {
      price: cheapest.price,
      marketId: cheapest.marketId,
    });
    if (target === "trip") {
      toast(`${product.name} added to your active trip`);
    } else {
      toast(`${product.name} added to a new trip draft`);
      router.push("/trip/new");
    }
  };

  return (
    <li className="rounded-2xl bg-surface p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">
          {product.name} <span className="font-normal text-muted">({product.unit})</span>
        </h2>
        <Badge>{CATEGORY_LABELS[product.category]}</Badge>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {prices.map((price) => (
          <li key={price.marketId} className="flex items-center gap-2 text-sm">
            <span
              aria-hidden
              className={cn(
                "size-2 shrink-0 rounded-full",
                price.tag === "cheapest"
                  ? "bg-primary"
                  : price.tag === "priciest"
                    ? "bg-danger"
                    : "bg-chart-neutral",
              )}
            />
            <span className="min-w-0 flex-1 truncate text-ink-soft">{price.marketName}</span>
            <span
              className={cn(
                "font-semibold tabular-nums",
                price.tag === "cheapest" && "text-primary-strong",
                price.tag === "priciest" && "text-danger",
              )}
            >
              {money(price.price)}
            </span>
            <span className="flex w-20 justify-end">
              {price.tag === "cheapest" && <Badge tone="success">Cheapest</Badge>}
              {price.tag === "priciest" && <Badge tone="danger">Priciest</Badge>}
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={addCheapest}
        className="mt-3 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-subtle text-sm font-semibold text-primary-strong hover:bg-primary-soft"
      >
        <Plus size={14} weight="bold" /> Add cheapest to active trip
      </button>
    </li>
  );
}
