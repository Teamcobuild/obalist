"use client";

import { ArrowLeft } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { IconButton } from "../ui/Button";

type PageHeaderProps = {
  title: string;
  /** Shows a back button. String = fallback href when there's no history. */
  back?: boolean | string;
  /** Large left-aligned title (tab roots) instead of a centred one */
  large?: boolean;
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  back,
  large,
  actions,
  className,
}: PageHeaderProps) {
  const router = useRouter();

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push(typeof back === "string" ? back : "/");
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex min-h-14 items-center gap-1 bg-canvas px-2 pt-[env(safe-area-inset-top)]",
        large && "px-4",
        className,
      )}
    >
      {back && (
        <IconButton label="Go back" onClick={goBack}>
          <ArrowLeft size={20} />
        </IconButton>
      )}
      <h1
        className={cn(
          "min-w-0 flex-1 truncate",
          large ? "text-2xl font-bold" : "text-center text-base font-semibold",
        )}
      >
        {title}
      </h1>
      <div className={cn("flex items-center", !large && "min-w-10 justify-end")}>
        {actions}
      </div>
    </header>
  );
}
