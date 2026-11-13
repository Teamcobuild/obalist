"use client";

import { Basket, Plus } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/Surface";
import { addToDraft } from "@/store/actions";
import { useAppState } from "@/store/hooks";
import { getLatestPrice } from "../lib";

export function EmptyTrip() {
  const router = useRouter();
  const { preferences, products, prices } = useAppState();
  const staples = preferences.stapleProductIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p) => p !== undefined);

  const quickAdd = (productId: string) => {
    addToDraft(productId, getLatestPrice(prices, productId) ?? 0);
    router.push("/trip/new");
  };

  return (
    <div className="flex flex-1 flex-col justify-center px-4 pb-8">
      <EmptyState
        icon={<Basket size={30} weight="duotone" />}
        title="Your basket is empty"
        description="Set a target amount for your market run and start building your list to stay on track."
        action={
          <ButtonLink href="/trip/new" icon={<Plus size={16} weight="bold" />}>
            Plan a New Trip
          </ButtonLink>
        }
      />
      {staples.length > 0 && (
        <section className="mt-6" aria-labelledby="staples-heading">
          <h2 id="staples-heading" className="text-sm text-muted">
            Planning a trip? Add staples fast
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {staples.map((product) => (
              <Chip key={product.id} onClick={() => quickAdd(product.id)}>
                <Plus size={12} weight="bold" />
                {product.name}
              </Chip>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
