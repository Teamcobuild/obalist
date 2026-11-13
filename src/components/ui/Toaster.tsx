"use client";

import { CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

type Toast = { id: number; message: string; tone: "success" | "error" };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const EMPTY: Toast[] = [];

/** Shows a short, auto-dismissing status message. */
export function toast(message: string, tone: Toast["tone"] = "success") {
  const id = nextId++;
  toasts = [...toasts, { id, message, tone }].slice(-3);
  emit();
  window.setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id);
    emit();
  }, 2800);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function Toaster() {
  const items = useSyncExternalStore(
    subscribe,
    () => toasts,
    () => EMPTY,
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center gap-2 px-4 pt-[max(env(safe-area-inset-top),12px)]"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            "flex max-w-sm animate-toast-in items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-white",
            item.tone === "success" ? "bg-ink" : "bg-danger",
          )}
        >
          {item.tone === "success" ? (
            <CheckCircle size={18} weight="fill" className="text-primary" />
          ) : (
            <WarningCircle size={18} weight="fill" />
          )}
          {item.message}
        </div>
      ))}
    </div>
  );
}
