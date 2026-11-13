"use client";

import {
  DotsThreeVertical,
  Info,
  PencilSimple,
  Plus,
  ShoppingCart,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ScreenSkeleton } from "@/components/layout/ScreenSkeleton";
import { Button, IconButton } from "@/components/ui/Button";
import { CheckMark } from "@/components/ui/Checkbox";
import { Badge } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { ProgressBar, SectionHeading, StatTile } from "@/components/ui/Surface";
import { toast } from "@/components/ui/Toaster";
import { formatPercent, pluralize } from "@/lib/format";
import type { Trip, TripItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { completeTrip, deleteTrip, startShopping } from "@/store/actions";
import { StoreGate, useAppState } from "@/store/hooks";
import { useActiveTrip, useLookups, useMoney } from "@/store/selectors";
import { getTripTotals, itemExpectedTotal } from "../lib";
import { EmptyTrip } from "./EmptyTrip";
import { ItemPriceSheet } from "./ItemPriceSheet";
import { UnplannedItemSheet } from "./UnplannedItemSheet";

export function ActiveTripScreen() {
  return (
    <StoreGate
      fallback={
        <>
          <PageHeader title="Your Active Trip" back="/" />
          <ScreenSkeleton blocks={[220, 320]} />
        </>
      }
    >
      <ActiveTrip />
    </StoreGate>
  );
}

function ActiveTrip() {
  const trip = useActiveTrip();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <PageHeader
        title="Your Active Trip"
        back="/"
        actions={
          trip && (
            <IconButton label="Trip options" onClick={() => setMenuOpen(true)}>
              <DotsThreeVertical size={22} weight="bold" />
            </IconButton>
          )
        }
      />
      {trip ? (
        <TripView key={trip.id} trip={trip} menuOpen={menuOpen} onMenuClose={() => setMenuOpen(false)} />
      ) : (
        <EmptyTrip />
      )}
    </>
  );
}

type SheetState =
  | { kind: "none" }
  | { kind: "item"; itemId: string }
  | { kind: "unplanned" }
  | { kind: "finish" };

function TripView({
  trip,
  menuOpen,
  onMenuClose,
}: {
  trip: Trip;
  menuOpen: boolean;
  onMenuClose: () => void;
}) {
  const router = useRouter();
  const money = useMoney();
  const { marketName, productLabel } = useLookups();
  const { budgetAlerts } = useAppState().preferences;
  const [sheet, setSheet] = useState<SheetState>({ kind: "none" });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totals = getTripTotals(trip);
  const shopping = trip.status === "shopping";
  const over = totals.remaining < 0;
  const nearLimit = shopping && budgetAlerts && totals.budgetUsed >= 0.9;
  const selectedItem =
    sheet.kind === "item" ? (trip.items.find((i) => i.id === sheet.itemId) ?? null) : null;

  const openItem = (item: TripItem) => {
    if (!shopping) {
      startShopping(trip.id);
      toast("Shopping started — prices are being tracked");
    }
    setSheet({ kind: "item", itemId: item.id });
  };

  const close = () => setSheet({ kind: "none" });

  return (
    <main className="flex flex-col gap-4 px-4 pb-28">
      {/* Summary */}
      <section className="rounded-2xl bg-surface p-5" aria-labelledby="trip-market">
        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-primary-strong uppercase">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          {shopping ? "Shopping · Live tracking" : "Prepared · Ready to shop"}
        </p>
        <h2 id="trip-market" className="mt-2 text-2xl font-bold">
          {marketName(trip.marketId)}
        </h2>
        <p className="mt-1 text-sm text-muted">
          {pluralize(totals.itemCount, "item")} · Expected {money(totals.expected)} ·
          Budget {money(trip.budget)}
        </p>

        <div className="mt-4 flex items-center justify-between text-xs">
          <span className="text-muted">{shopping ? "Spent so far" : "Expected spend"}</span>
          <span className={cn("font-semibold", over ? "text-danger" : "text-primary-strong")}>
            {formatPercent(totals.budgetUsed * 100)} of budget
          </span>
        </div>
        <ProgressBar
          className="mt-1.5"
          value={totals.budgetUsed}
          label={shopping ? "Budget spent" : "Budget planned"}
          tone={over ? "danger" : totals.budgetUsed >= 0.9 ? "warning" : "primary"}
        />

        <div className="mt-4 flex gap-2">
          <StatTile
            value={shopping ? `${totals.boughtCount}/${totals.itemCount}` : totals.itemCount}
            label={shopping ? "In basket" : "Items"}
          />
          <StatTile
            value={money(shopping ? totals.spent : totals.expected)}
            label={shopping ? "Spent" : "Expected"}
          />
          <StatTile
            value={money(Math.abs(totals.remaining))}
            label={over ? "Over" : "Remaining"}
            tone={over ? "danger" : "success"}
          />
        </div>
      </section>

      {nearLimit && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-sm text-danger">
          <WarningCircle size={20} weight="fill" className="mt-0.5 shrink-0" />
          <p>
            {over
              ? `You're ${money(-totals.remaining)} over budget.`
              : `Heads up: only ${money(totals.remaining)} left in your budget.`}
          </p>
        </div>
      )}

      {/* Items */}
      <section className="rounded-2xl bg-surface p-4" aria-labelledby="items-heading">
        <SectionHeading
          action={
            <Link
              href="/trip/edit"
              className="flex items-center gap-1 text-sm font-semibold text-primary-strong"
            >
              <PencilSimple size={14} weight="bold" /> Edit list
            </Link>
          }
        >
          <span id="items-heading">{shopping ? "Your basket" : "Items to buy"}</span>
        </SectionHeading>

        <ul className="mt-2 flex flex-col">
          {trip.items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => openItem(item)}
                aria-label={`${productLabel(item.productId)}, ${item.bought ? "in basket" : "not bought"}`}
                className="flex w-full items-center gap-3 py-3 text-left"
              >
                <CheckMark checked={item.bought} />
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block truncate text-[15px] font-medium",
                      item.bought && "text-muted line-through decoration-chart-neutral",
                    )}
                  >
                    {productLabel(item.productId)}
                  </span>
                  {(item.quantity > 1 || !item.planned) && (
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      {item.quantity > 1 && <span>Qty {item.quantity}</span>}
                      {!item.planned && <Badge tone="warning" className="h-5">Unplanned</Badge>}
                    </span>
                  )}
                </span>
                <ItemPrice item={item} />
              </button>
            </li>
          ))}
        </ul>

        {shopping && (
          <Button
            variant="secondary"
            fullWidth
            className="mt-2"
            icon={<Plus size={16} weight="bold" />}
            onClick={() => setSheet({ kind: "unplanned" })}
          >
            Add unplanned item
          </Button>
        )}
      </section>

      {!shopping && (
        <p className="flex items-start gap-2 px-1 text-xs leading-5 text-muted">
          <Info size={16} className="mt-0.5 shrink-0" />
          Tap “Start Shopping Now” when you’re at the market to begin live price tracking.
        </p>
      )}

      {/* Primary action, pinned above the bottom nav */}
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 bg-canvas px-4 pt-2 pb-3">
        {shopping ? (
          <Button size="lg" fullWidth onClick={() => setSheet({ kind: "finish" })}>
            Finish Trip
          </Button>
        ) : (
          <Button
            size="lg"
            fullWidth
            icon={<ShoppingCart size={18} weight="bold" />}
            onClick={() => {
              startShopping(trip.id);
              toast("Shopping started — tap items as you buy them");
            }}
          >
            Start Shopping Now
          </Button>
        )}
      </div>

      <ItemPriceSheet trip={trip} item={selectedItem} onClose={close} />
      <UnplannedItemSheet trip={trip} open={sheet.kind === "unplanned"} onClose={close} />

      <Sheet
        open={sheet.kind === "finish"}
        onClose={close}
        title="Finish this trip?"
        footer={
          <Button
            size="lg"
            fullWidth
            onClick={() => {
              completeTrip(trip.id);
              toast("Trip saved to your history");
              router.push("/");
            }}
          >
            Complete trip
          </Button>
        }
      >
        <div className="flex flex-col gap-4 pt-2">
          <div className="flex gap-2">
            <StatTile value={money(totals.spent)} label="Spent" />
            <StatTile value={money(trip.budget)} label="Budget" />
            <StatTile
              value={money(Math.abs(totals.remaining))}
              label={over ? "Over" : "Saved"}
              tone={over ? "danger" : "success"}
            />
          </div>
          {totals.unplanned > 0 && (
            <p className="text-sm text-ink-soft">
              Includes {money(totals.unplanned)} of unplanned purchases.
            </p>
          )}
          {totals.boughtCount < totals.itemCount && (
            <p className="rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning-ink">
              {pluralize(totals.itemCount - totals.boughtCount, "item")} not in your
              basket will be left off this trip’s record.
            </p>
          )}
        </div>
      </Sheet>

      <Sheet
        open={menuOpen}
        onClose={() => {
          onMenuClose();
          setConfirmDelete(false);
        }}
        title="Trip options"
      >
        <div className="flex flex-col gap-2 pt-2">
          <Button
            variant="ghost"
            fullWidth
            className="justify-start bg-subtle"
            icon={<PencilSimple size={18} />}
            onClick={() => {
              onMenuClose();
              router.push("/trip/edit");
            }}
          >
            Edit trip
          </Button>
          {confirmDelete ? (
            <div className="flex flex-col gap-2 rounded-2xl bg-danger-soft p-4">
              <p className="text-sm text-danger">
                Delete this trip and its list? This can’t be undone.
              </p>
              <div className="flex gap-2">
                <Button variant="ghost" className="flex-1 bg-surface" onClick={() => setConfirmDelete(false)}>
                  Keep it
                </Button>
                <Button
                  className="flex-1 bg-danger hover:bg-danger/90"
                  onClick={() => {
                    deleteTrip(trip.id);
                    onMenuClose();
                    toast("Trip deleted");
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="danger"
              fullWidth
              className="justify-start"
              icon={<Trash size={18} />}
              onClick={() => setConfirmDelete(true)}
            >
              Delete trip
            </Button>
          )}
        </div>
      </Sheet>
    </main>
  );
}

function ItemPrice({ item }: { item: TripItem }) {
  const money = useMoney();
  if (!item.bought) {
    return (
      <span className="text-sm font-semibold text-ink-soft tabular-nums">
        {money(itemExpectedTotal(item))}
      </span>
    );
  }
  const actual = item.quantity * (item.actualPrice ?? item.expectedPrice);
  const diff = item.planned ? actual - itemExpectedTotal(item) : 0;
  return (
    <span className="flex flex-col items-end">
      <span className="text-sm font-semibold tabular-nums">{money(actual)}</span>
      {diff !== 0 && (
        <span className={cn("text-xs tabular-nums", diff > 0 ? "text-danger" : "text-primary-strong")}>
          {diff > 0 ? "+" : "−"}
          {money(Math.abs(diff))}
        </span>
      )}
    </span>
  );
}
