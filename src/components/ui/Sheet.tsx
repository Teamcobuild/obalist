"use client";

import { X } from "@phosphor-icons/react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconButton } from "./Button";

type SheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Visually hide the title (it is still announced) */
  hideTitle?: boolean;
  children: ReactNode;
  /** Sticky action area at the bottom of the sheet */
  footer?: ReactNode;
  className?: string;
};

/**
 * Bottom sheet built on the native <dialog>: focus trapping, Escape to close,
 * inert background and top-layer stacking come from the browser.
 */
export function Sheet({
  open,
  onClose,
  title,
  hideTitle,
  children,
  footer,
  className,
}: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Clicks on the backdrop land on the <dialog> element itself.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "m-0 mt-auto max-h-[90dvh] w-full max-w-none bg-transparent p-0 text-ink open:flex open:animate-sheet-up",
        className,
      )}
    >
      <div className="flex max-h-[90dvh] w-full flex-col rounded-t-3xl bg-surface">
        <div className="flex shrink-0 justify-center pt-2.5" aria-hidden>
          <span className="h-1 w-10 rounded-full bg-chart-neutral" />
        </div>
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pt-2 pb-1">
          <h2
            id={titleId}
            className={cn("text-base font-semibold", hideTitle && "sr-only")}
          >
            {title}
          </h2>
          <IconButton label="Close" onClick={onClose} className="-mr-2 ml-auto size-9 bg-subtle">
            <X size={16} weight="bold" />
          </IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
          {open ? children : null}
        </div>
        {footer && open && (
          <div className="pb-safe shrink-0 px-5 pt-1">
            <div className="pb-4">{footer}</div>
          </div>
        )}
      </div>
    </dialog>
  );
}
