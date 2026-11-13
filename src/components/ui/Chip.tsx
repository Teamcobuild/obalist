import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type ChipProps = ComponentProps<"button"> & { selected?: boolean };

/** Pill button for filters, quick-add and single-choice selections. */
export function Chip({ selected, className, type = "button", ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
        selected
          ? "bg-primary text-white"
          : "bg-surface text-ink-soft hover:bg-subtle",
        className,
      )}
      {...props}
    />
  );
}

type Tone = "success" | "warning" | "danger" | "neutral" | "info";

const tones: Record<Tone, string> = {
  success: "bg-primary-soft text-primary-strong",
  warning: "bg-warning-soft text-warning-ink",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-subtle text-ink-soft",
  info: "bg-info-soft text-info",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: ComponentProps<"span"> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
