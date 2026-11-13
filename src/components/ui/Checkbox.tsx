import { Check } from "@phosphor-icons/react/ssr";
import { cn } from "@/lib/utils";

/** Visual check indicator. Pair with a button/label that owns the semantics. */
export function CheckMark({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-lg transition-colors",
        checked ? "bg-primary text-white" : "bg-subtle text-transparent",
      )}
    >
      <Check size={14} weight="bold" />
    </span>
  );
}
