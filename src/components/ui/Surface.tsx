import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** White content block on the canvas. Separation comes from contrast alone. */
export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("rounded-2xl bg-surface p-4", className)} {...props} />
  );
}

export function SectionHeading({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3", className)}>
      <h2 className="text-xs font-semibold tracking-wide text-muted uppercase">
        {children}
      </h2>
      {action}
    </div>
  );
}

export function StatTile({
  value,
  label,
  tone = "default",
  className,
}: {
  value: ReactNode;
  label: string;
  tone?: "default" | "success" | "danger";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center rounded-xl bg-subtle px-2 py-3 text-center",
        className,
      )}
    >
      <span
        className={cn(
          "text-base font-bold tabular-nums",
          tone === "success" && "text-primary-strong",
          tone === "danger" && "text-danger",
        )}
      >
        {value}
      </span>
      <span className="mt-0.5 text-xs text-muted">{label}</span>
    </div>
  );
}

export function ProgressBar({
  value,
  label,
  tone = "primary",
  className,
}: {
  /** 0..1, values above 1 render full */
  value: number;
  label: string;
  tone?: "primary" | "warning" | "danger";
  className?: string;
}) {
  const pct = Math.round(Math.min(Math.max(value, 0), 1) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn("h-2 w-full overflow-hidden rounded-full bg-subtle", className)}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "primary" && "bg-primary",
          tone === "warning" && "bg-warning",
          tone === "danger" && "bg-danger",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-2xl bg-surface", className)}
      {...props}
    />
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("flex flex-col items-center px-6 py-10 text-center", className)}
    >
      <div className="flex size-16 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
        {icon}
      </div>
      <h2 className="mt-5 text-lg font-bold">{title}</h2>
      <p className="mt-1.5 max-w-xs text-sm leading-6 text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
