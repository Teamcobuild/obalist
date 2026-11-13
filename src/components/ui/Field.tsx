import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const inputBase =
  "h-12 w-full rounded-xl bg-subtle px-4 text-[15px] text-ink placeholder:text-muted outline-none transition-colors focus:bg-primary-soft/60 aria-invalid:bg-danger-soft";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  /** Rendered inside the input on the left, e.g. a currency symbol or icon */
  leading?: ReactNode;
  hideLabel?: boolean;
};

/** Labelled text input with hint/error wiring for screen readers. */
export function TextField({
  label,
  hint,
  error,
  leading,
  hideLabel,
  className,
  id,
  ...props
}: ComponentProps<"input"> & FieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label
        htmlFor={inputId}
        className={cn("text-sm font-medium text-ink-soft", hideLabel && "sr-only")}
      >
        {label}
      </label>
      <div className="relative">
        {leading && (
          <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-muted">
            {leading}
          </span>
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(inputBase, leading ? "pl-10" : undefined)}
          {...props}
        />
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SelectField({
  label,
  error,
  className,
  children,
  id,
  ...props
}: ComponentProps<"select"> & { label: string; error?: string }) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={selectId} className="text-sm font-medium text-ink-soft">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        className={cn(inputBase, "appearance-none")}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs font-medium text-danger">{error}</p>}
    </div>
  );
}
