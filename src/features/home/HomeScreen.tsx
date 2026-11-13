"use client";

import {
  ArrowRight,
  Basket,
  CaretRight,
  Plus,
  Scales,
  Storefront,
} from "@phosphor-icons/react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ScreenSkeleton } from "@/components/layout/ScreenSkeleton";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Chip";
import { Card, ProgressBar, SectionHeading } from "@/components/ui/Surface";
import { formatShortDate, initials, pluralize } from "@/lib/format";
import type { Trip } from "@/lib/types";
import { getSummary, tripsInPeriod } from "@/features/analytics/lib";
import { TripDetailsSheet } from "@/features/trips/components/TripDetailsSheet";
import {
  getCompletedTrips,
  getTripTotals,
  tripDate,
} from "@/features/trips/lib";
import { StoreGate, useAppState } from "@/store/hooks";
import { useActiveTrip, useLookups, useMoney, useNow } from "@/store/selectors";

export function HomeScreen() {
  return (
    <StoreGate fallback={<ScreenSkeleton blocks={[56, 180, 120, 260]} />}>
      <Home />
    </StoreGate>
  );
}

function greeting(now: Date) {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Home() {
  const { profile, trips } = useAppState();
  const now = useNow();
  const firstName = profile.name.split(" ")[0] || "there";

  return (
    <main className="flex flex-col gap-5 px-4 pt-[max(env(safe-area-inset-top),16px)]">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{greeting(now)},</p>
          <h1 className="text-2xl font-bold">{firstName}</h1>
        </div>
        <Link
          href="/profile"
          aria-label="Your profile"
          className="flex size-11 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary-strong"
        >
          {initials(profile.name)}
        </Link>
      </header>

      <ActiveTripPanel />
      <MonthSnapshot />

      <div className="grid grid-cols-2 gap-3">
        <QuickAction
          href="/compare"
          icon={<Scales size={22} weight="duotone" />}
          title="Compare prices"
          subtitle="Across your markets"
        />
        <QuickAction
          href="/analytics"
          icon={<Storefront size={22} weight="duotone" />}
          title="Best day to shop"
          subtitle="See price trends"
        />
      </div>

      <RecentTrips trips={trips} />
    </main>
  );
}

function ActiveTripPanel() {
  const trip = useActiveTrip();
  const money = useMoney();
  const { marketName } = useLookups();

  if (!trip) {
    return (
      <Card className="flex flex-col items-start gap-4 bg-primary p-5 text-white">
        <div className="flex size-11 items-center justify-center rounded-full bg-white/15">
          <Basket size={22} weight="duotone" />
        </div>
        <div>
          <h2 className="text-lg font-bold">No trip planned yet</h2>
          <p className="mt-1 text-sm text-white/85">
            Set a budget and build your list before you head to the market.
          </p>
        </div>
        <ButtonLink
          href="/trip/new"
          className="bg-white text-primary-strong hover:bg-white/90"
          icon={<Plus size={16} weight="bold" />}
        >
          Plan a New Trip
        </ButtonLink>
      </Card>
    );
  }

  const totals = getTripTotals(trip);
  const shopping = trip.status === "shopping";
  const over = totals.remaining < 0;

  return (
    <Link href="/trip" className="block rounded-2xl bg-surface p-5">
      <div className="flex items-center justify-between gap-3">
        <Badge tone={shopping ? "info" : "success"}>
          {shopping ? "Shopping now" : "Ready to shop"}
        </Badge>
        <span className="flex items-center gap-1 text-sm font-semibold text-primary-strong">
          {shopping ? "Continue" : "Open list"} <ArrowRight size={14} weight="bold" />
        </span>
      </div>
      <h2 className="mt-3 text-xl font-bold">{marketName(trip.marketId)}</h2>
      <p className="mt-1 text-sm text-muted">
        {shopping
          ? `${totals.boughtCount} of ${pluralize(totals.itemCount, "item")} in basket`
          : `${pluralize(totals.itemCount, "item")} planned`}
      </p>
      <div className="mt-4 flex items-baseline justify-between text-sm">
        <span className="font-semibold tabular-nums">
          {money(shopping ? totals.spent : totals.expected)}
          <span className="font-normal text-muted"> of {money(trip.budget)}</span>
        </span>
        <span className={over ? "font-semibold text-danger" : "text-muted"}>
          {over
            ? `${money(-totals.remaining)} over`
            : `${money(totals.remaining)} left`}
        </span>
      </div>
      <ProgressBar
        className="mt-2"
        value={totals.budgetUsed}
        tone={over ? "danger" : totals.budgetUsed >= 0.9 ? "warning" : "primary"}
        label="Budget used"
      />
    </Link>
  );
}

function MonthSnapshot() {
  const { trips } = useAppState();
  const money = useMoney();
  const now = useNow();
  const summary = useMemo(() => getSummary(tripsInPeriod(trips, "month", now)), [trips, now]);
  const monthName = now.toLocaleDateString("en-GB", { month: "long" });

  return (
    <Link href="/analytics" className="block rounded-2xl bg-surface p-5">
      <SectionHeading action={<CaretRight size={16} className="text-muted" />}>
        {monthName} so far
      </SectionHeading>
      <p className="mt-2 text-3xl font-bold tabular-nums">{money(summary.totalSpend)}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
        <span>{pluralize(summary.tripCount, "trip")}</span>
        {summary.tripCount > 0 && (
          <Badge tone={summary.savedVsBudget >= 0 ? "success" : "danger"}>
            {summary.savedVsBudget >= 0
              ? `${money(summary.savedVsBudget)} under budget`
              : `${money(-summary.savedVsBudget)} over budget`}
          </Badge>
        )}
      </div>
    </Link>
  );
}

function QuickAction({
  href,
  icon,
  title,
  subtitle,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <Link href={href} className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
      <span className="flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
        {icon}
      </span>
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-muted">{subtitle}</span>
      </span>
    </Link>
  );
}

function RecentTrips({ trips }: { trips: Trip[] }) {
  const money = useMoney();
  const { marketName } = useLookups();
  const [selected, setSelected] = useState<Trip | null>(null);
  const recent = useMemo(() => getCompletedTrips(trips).slice(0, 5), [trips]);

  return (
    <section className="flex flex-col gap-3">
      <SectionHeading>Recent trips</SectionHeading>
      {recent.length === 0 ? (
        <Card className="text-sm text-muted">
          Completed trips will show up here.
        </Card>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-2xl bg-surface">
          {recent.map((trip) => {
            const totals = getTripTotals(trip);
            const over = totals.spent > trip.budget;
            return (
              <li key={trip.id}>
                <button
                  type="button"
                  onClick={() => setSelected(trip)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-subtle/60"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-subtle text-ink-soft">
                    <Storefront size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {marketName(trip.marketId)}
                    </span>
                    <span className="block text-xs text-muted">
                      {formatShortDate(tripDate(trip))} · {pluralize(trip.items.length, "item")}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-semibold tabular-nums">
                      {money(totals.spent)}
                    </span>
                    <span className={over ? "text-xs text-danger" : "text-xs text-primary-strong"}>
                      {over ? "Over budget" : "Under budget"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <TripDetailsSheet trip={selected} onClose={() => setSelected(null)} />
    </section>
  );
}
