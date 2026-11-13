"use client";

import { ArrowsClockwise } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { StatTile } from "@/components/ui/Surface";
import { toast } from "@/components/ui/Toaster";
import { formatLongDate } from "@/lib/format";
import type { Trip } from "@/lib/types";
import { reuseTripAsDraft } from "@/store/actions";
import { useActiveTrip, useLookups, useMoney } from "@/store/selectors";
import { getTripTotals, tripDate } from "../lib";

type Props = { trip: Trip | null; onClose: () => void };

/** Read-only receipt for a completed trip, with "plan again". */
export function TripDetailsSheet({ trip, onClose }: Props) {
  const router = useRouter();
  const money = useMoney();
  const lookups = useLookups();
  const activeTrip = useActiveTrip();

  const totals = trip ? getTripTotals(trip) : null;

  const planAgain = () => {
    if (!trip) return;
    if (activeTrip) {
      toast("Finish your active trip first", "error");
      return;
    }
    reuseTripAsDraft(trip.id);
    onClose();
    router.push("/trip/new");
  };

  return (
    <Sheet
      open={trip !== null}
      onClose={onClose}
      title={trip ? lookups.marketName(trip.marketId) : "Trip"}
      footer={
        <Button
          fullWidth
          size="lg"
          variant="secondary"
          icon={<ArrowsClockwise size={18} weight="bold" />}
          onClick={planAgain}
        >
          Plan this trip again
        </Button>
      }
    >
      {trip && totals && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted">{formatLongDate(tripDate(trip))}</p>
          <div className="flex gap-2">
            <StatTile value={money(totals.spent)} label="Spent" />
            <StatTile value={money(trip.budget)} label="Budget" />
            <StatTile
              value={money(Math.abs(trip.budget - totals.spent))}
              label={totals.spent > trip.budget ? "Over" : "Saved"}
              tone={totals.spent > trip.budget ? "danger" : "success"}
            />
          </div>
          <ul className="flex flex-col">
            {trip.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {lookups.productLabel(item.productId)}
                  </p>
                  <p className="text-xs text-muted">
                    {item.quantity} × {money(item.actualPrice ?? item.expectedPrice)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {!item.planned && <Badge tone="warning">Unplanned</Badge>}
                  <span className="text-sm font-semibold tabular-nums">
                    {money(item.quantity * (item.actualPrice ?? item.expectedPrice))}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}
