import { Skeleton } from "../ui/Surface";

/** Placeholder shown on the server and during hydration, before client data loads. */
export function ScreenSkeleton({ blocks = [160, 96, 240] }: { blocks?: number[] }) {
  return (
    <div className="flex flex-col gap-3 px-4 pt-2" aria-busy="true" aria-label="Loading">
      {blocks.map((height, i) => (
        <Skeleton key={i} className="w-full" style={{ height }} />
      ))}
    </div>
  );
}
