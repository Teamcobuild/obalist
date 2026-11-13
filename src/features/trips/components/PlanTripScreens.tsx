"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { ScreenSkeleton } from "@/components/layout/ScreenSkeleton";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toaster";
import { clearDraft, createTrip, editTrip, saveDraft } from "@/store/actions";
import { StoreGate, useAppState } from "@/store/hooks";
import { useActiveTrip } from "@/store/selectors";
import { TripForm } from "./TripForm";

const skeleton = (title: string) => (
  <>
    <PageHeader title={title} back="/trip" />
    <ScreenSkeleton blocks={[110, 90, 260]} />
  </>
);

/* ---------------------------------------------------------------- new */

export function NewTripScreen() {
  return (
    <StoreGate fallback={skeleton("Plan a New Trip")}>
      <NewTrip />
    </StoreGate>
  );
}

function NewTrip() {
  const router = useRouter();
  const { draft } = useAppState();
  const activeTrip = useActiveTrip();

  // Only one trip can be active at a time.
  useEffect(() => {
    if (activeTrip) router.replace("/trip");
  }, [activeTrip, router]);
  if (activeTrip) return skeleton("Plan a New Trip");

  const hasDraft = Boolean(draft && (draft.items.length || draft.budget));

  return (
    <>
      <PageHeader
        title="Plan a New Trip"
        back="/trip"
        actions={
          hasDraft && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                clearDraft();
                router.back();
              }}
            >
              Discard
            </Button>
          )
        }
      />
      <TripForm
        initial={draft ?? { items: [] }}
        submitLabel="Save Trip"
        onChange={saveDraft}
        onSubmit={(input) => {
          createTrip(input);
          toast("Trip planned. You're ready to shop");
          router.replace("/trip");
        }}
      />
    </>
  );
}

/* --------------------------------------------------------------- edit */

export function EditTripScreen() {
  return (
    <StoreGate fallback={skeleton("Edit Trip")}>
      <EditTrip />
    </StoreGate>
  );
}

function EditTrip() {
  const router = useRouter();
  const trip = useActiveTrip();

  useEffect(() => {
    if (!trip) router.replace("/trip");
  }, [trip, router]);
  if (!trip) return skeleton("Edit Trip");

  // Impulse buys are managed from the basket, not the plan.
  const planned = trip.items.filter((item) => item.planned);

  return (
    <>
      <PageHeader title="Edit Trip" back="/trip" />
      <TripForm
        key={trip.id}
        initial={{
          marketId: trip.marketId,
          budget: trip.budget,
          items: planned.map(({ productId, quantity, expectedPrice }) => ({
            productId,
            quantity,
            expectedPrice,
          })),
        }}
        submitLabel="Save Changes"
        onSubmit={(input) => {
          editTrip(trip.id, input);
          toast("Trip updated");
          router.back();
        }}
      />
    </>
  );
}
