"use client";

import { WarningCircle } from "@phosphor-icons/react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Surface";

export default function ErrorBoundary({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center px-4">
      <EmptyState
        icon={<WarningCircle size={28} weight="duotone" />}
        title="Something went wrong"
        description="We couldn't load this screen. Your data is safe on this device."
        action={
          <div className="flex gap-2">
            <Button onClick={() => retry()}>Try again</Button>
            <ButtonLink href="/" variant="secondary">
              Home
            </ButtonLink>
          </div>
        }
      />
    </main>
  );
}
