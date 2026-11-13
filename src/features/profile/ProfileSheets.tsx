"use client";

import { Check, CopySimple, ShareNetwork, Star } from "@phosphor-icons/react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toaster";
import { CURRENCIES, formatMoney } from "@/lib/format";
import type { CurrencyCode } from "@/lib/types";
import { cn } from "@/lib/utils";
import { getTripTotals } from "@/features/trips/lib";
import {
  resetDemoData,
  setCurrency,
  toggleInList,
  updateProfile,
} from "@/store/actions";
import { useAppState } from "@/store/hooks";
import { useActiveTrip, useLookups } from "@/store/selectors";

type SheetProps = { open: boolean; onClose: () => void };

/* ------------------------------------------------------------ profile */

export function EditProfileSheet({ open, onClose }: SheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Edit Profile">
      <EditProfileForm onDone={onClose} />
    </Sheet>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function EditProfileForm({ onDone }: { onDone: () => void }) {
  const { profile } = useAppState();
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const next = {
      name: name.trim() ? undefined : "Enter your name",
      email: EMAIL_PATTERN.test(email.trim()) ? undefined : "Enter a valid email address",
    };
    setErrors(next);
    if (next.name || next.email) return;
    updateProfile({ name: name.trim(), email: email.trim() });
    toast("Profile updated");
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4 pt-2">
      <TextField
        label="Name"
        autoComplete="name"
        value={name}
        error={errors.name}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button type="submit" size="lg" fullWidth>
        Save
      </Button>
    </form>
  );
}

/* ----------------------------------------------------------- markets */

export function FavoriteMarketsSheet({ open, onClose }: SheetProps) {
  const { markets, preferences } = useAppState();
  return (
    <Sheet open={open} onClose={onClose} title="Favorite Markets">
      <p className="pb-3 text-sm text-muted">
        Favourites appear first when you plan a trip. Add new markets while planning.
      </p>
      <ul className="flex flex-col gap-2">
        {markets.map((market) => {
          const favorite = preferences.favoriteMarketIds.includes(market.id);
          return (
            <li key={market.id}>
              <button
                type="button"
                aria-pressed={favorite}
                onClick={() => toggleInList("favoriteMarketIds", market.id)}
                className="flex w-full items-center gap-3 rounded-xl bg-subtle px-4 py-3 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{market.name}</span>
                  {market.area && <span className="block text-xs text-muted">{market.area}</span>}
                </span>
                <Star
                  size={20}
                  weight={favorite ? "fill" : "regular"}
                  className={favorite ? "text-warning" : "text-muted"}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ----------------------------------------------------------- staples */

export function StaplesSheet({ open, onClose }: SheetProps) {
  const { products, preferences } = useAppState();
  return (
    <Sheet open={open} onClose={onClose} title="Quick Add Staples">
      <p className="pb-3 text-sm text-muted">
        Staples show up as one-tap chips when you start planning a trip.
      </p>
      <ul className="flex flex-wrap gap-2">
        {products.map((product) => {
          const selected = preferences.stapleProductIds.includes(product.id);
          return (
            <li key={product.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => toggleInList("stapleProductIds", product.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
                  selected ? "bg-primary text-white" : "bg-subtle text-ink-soft",
                )}
              >
                {selected && <Check size={12} weight="bold" />}
                {product.name}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ---------------------------------------------------------- currency */

export function CurrencySheet({ open, onClose }: SheetProps) {
  const { preferences } = useAppState();
  return (
    <Sheet open={open} onClose={onClose} title="Currency & Region">
      <p className="pb-3 text-sm text-muted">
        Choose the currency your markets use. Amounts are not converted.
      </p>
      <ul role="radiogroup" aria-label="Currency" className="flex flex-col gap-2">
        {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => {
          const selected = preferences.currency === code;
          return (
            <li key={code}>
              <button
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setCurrency(code);
                  onClose();
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left",
                  selected ? "bg-primary-soft" : "bg-subtle",
                )}
              >
                <span className="w-12 text-lg font-bold">{CURRENCIES[code].symbol}</span>
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold">{CURRENCIES[code].label}</span>
                  <span className="block text-xs text-muted">{code}</span>
                </span>
                {selected && <Check size={18} weight="bold" className="text-primary-strong" />}
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

/* ------------------------------------------------------------- share */

export function ShareListSheet({ open, onClose }: SheetProps) {
  const trip = useActiveTrip();
  const { preferences } = useAppState();
  const { marketName, productLabel } = useLookups();

  const text = trip
    ? [
        `🛒 ObaList: ${marketName(trip.marketId)}`,
        `Budget: ${formatMoney(trip.budget, preferences.currency)}`,
        "",
        ...trip.items.map(
          (item) =>
            `${item.bought ? "✓" : "•"} ${productLabel(item.productId)}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`,
        ),
        "",
        `Expected total: ${formatMoney(getTripTotals(trip).expected, preferences.currency)}`,
      ].join("\n")
    : "";

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: "Shopping list", text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast("List copied to clipboard");
    } catch (error) {
      if ((error as Error).name !== "AbortError") toast("Couldn't share the list", "error");
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Share Lists"
      footer={
        trip && (
          <Button
            size="lg"
            fullWidth
            icon={
              typeof navigator !== "undefined" && "share" in navigator ? (
                <ShareNetwork size={18} weight="bold" />
              ) : (
                <CopySimple size={18} weight="bold" />
              )
            }
            onClick={share}
          >
            Share active list
          </Button>
        )
      }
    >
      {trip ? (
        <>
          <p className="pb-3 text-sm text-muted">
            Send your current list to someone in your household.
          </p>
          <pre className="rounded-2xl bg-subtle p-4 font-sans text-sm leading-6 whitespace-pre-wrap">
            {text}
          </pre>
        </>
      ) : (
        <p className="rounded-2xl bg-subtle p-4 text-sm text-muted">
          Plan a trip first. Then you can share its list from here.
        </p>
      )}
    </Sheet>
  );
}

/* ------------------------------------------------------------- reset */

export function ResetDataSheet({ open, onClose }: SheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Reset demo data?"
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" size="lg" className="flex-1 bg-subtle" onClick={onClose}>
            Cancel
          </Button>
          <Button
            size="lg"
            className="flex-1 bg-danger hover:bg-danger/90"
            onClick={() => {
              resetDemoData();
              toast("Demo data restored");
              onClose();
            }}
          >
            Reset
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-6 text-ink-soft">
        This replaces your trips, prices and settings on this device with the sample
        data. It can’t be undone.
      </p>
    </Sheet>
  );
}
