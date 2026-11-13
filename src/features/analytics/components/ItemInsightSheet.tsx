"use client";

import { Clock, Storefront, TrendDown, TrendUp } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { LineChart } from "@/components/charts/LineChart";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { toast } from "@/components/ui/Toaster";
import { formatMoneyCompact, formatPercent, formatRelativeDays } from "@/lib/format";
import type { ID } from "@/lib/types";
import { addToActiveTrip } from "@/store/actions";
import { useAppState } from "@/store/hooks";
import { useLookups, useMoney, useNow } from "@/store/selectors";
import { getItemInsight } from "../lib";

type Props = { productId: ID | null; onClose: () => void };

export function ItemInsightSheet({ productId, onClose }: Props) {
  const router = useRouter();
  const { productLabel } = useLookups();

  const add = () => {
    if (!productId) return;
    const target = addToActiveTrip(productId);
    onClose();
    if (target === "trip") toast("Added to your active trip");
    else {
      toast("Added to a new trip draft");
      router.push("/trip/new");
    }
  };

  return (
    <Sheet
      open={productId !== null}
      onClose={onClose}
      title={productId ? productLabel(productId) : "Item"}
      footer={
        <Button size="lg" fullWidth onClick={add}>
          Add to Active Trip
        </Button>
      }
    >
      {productId && <ItemInsightBody productId={productId} />}
    </Sheet>
  );
}

function ItemInsightBody({ productId }: { productId: ID }) {
  const state = useAppState();
  const money = useMoney();
  const now = useNow();
  const { marketName } = useLookups();
  const insight = useMemo(() => getItemInsight(state, productId, now), [state, productId, now]);
  const rising = (insight.priceChangePct ?? 0) > 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-3">
        <p className="text-3xl font-bold tabular-nums">
          {insight.latestPrice !== null ? money(insight.latestPrice) : "—"}
          <span className="ml-1 text-sm font-normal text-muted">/ unit</span>
        </p>
        {insight.priceChangePct !== null && (
          <Badge tone={rising ? "danger" : "success"}>
            {rising ? <TrendUp size={14} weight="bold" /> : <TrendDown size={14} weight="bold" />}
            {formatPercent(insight.priceChangePct, { signed: true })} this month
          </Badge>
        )}
      </div>

      {insight.weekly.length > 1 ? (
        <div className="rounded-2xl bg-subtle/50 p-3">
          <p className="mb-2 text-xs text-muted">Average price paid per week</p>
          <LineChart
            data={insight.weekly}
            label="Average weekly price"
            formatValue={money}
            formatTick={(v) => formatMoneyCompact(v, state.preferences.currency)}
            color={rising ? "var(--color-danger)" : "var(--color-primary-strong)"}
          />
        </div>
      ) : (
        <p className="rounded-2xl bg-subtle px-4 py-3 text-sm text-muted">
          Buy this item on a few more trips to see its price trend.
        </p>
      )}

      <ul className="flex flex-col gap-2">
        {insight.bestPrice && (
          <li className="flex items-center gap-3 rounded-xl bg-primary-soft px-4 py-3 text-sm">
            <Storefront size={18} className="shrink-0 text-primary-strong" />
            <span>
              Best price found at{" "}
              <strong className="font-semibold">{marketName(insight.bestPrice.marketId)}</strong>{" "}
              ({money(insight.bestPrice.price)})
            </span>
          </li>
        )}
        {insight.lastPurchased && (
          <li className="flex items-center gap-3 rounded-xl bg-subtle px-4 py-3 text-sm">
            <Clock size={18} className="shrink-0 text-muted" />
            <span>
              Last purchased: <strong className="font-semibold">{formatRelativeDays(insight.lastPurchased, now)}</strong>
            </span>
          </li>
        )}
      </ul>
    </div>
  );
}
