"use client";

import { Minus, Plus } from "@phosphor-icons/react";

type QuantityStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  label: string;
};

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label,
}: QuantityStepperProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex h-9 items-center rounded-full bg-subtle"
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
        className="flex size-9 items-center justify-center rounded-full text-ink-soft disabled:opacity-30"
      >
        <Minus size={14} weight="bold" />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        className="flex size-9 items-center justify-center rounded-full text-ink-soft disabled:opacity-30"
      >
        <Plus size={14} weight="bold" />
      </button>
    </div>
  );
}
