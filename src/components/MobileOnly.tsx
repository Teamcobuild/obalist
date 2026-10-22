"use client"
import { DeviceMobile, WarningCircle } from "@phosphor-icons/react";
import type { ReactNode } from "react";

type MobileOnlyProps = {
  children: ReactNode;
};

export default function MobileOnly({ children }: MobileOnlyProps) {
  return (
    <>
      <div className="md:hidden">{children}</div>
      <main
        className="hidden min-h-screen items-center justify-center bg-slate-50 px-6 py-12 text-center md:flex"
        role="alert"
        aria-labelledby="mobile-only-title"
      >
        <div className="w-full max-w-md rounded-3xl bg-white p-8 sm:p-10">
          <h1
            id="mobile-only-title"
            className="mt-4 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl"
          >
            ObaList is designed for your phone!
          </h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Switch to a mobile device to plan your shopping list, track
            spending, and manage your market runs.
          </p>
        </div>
      </main>
    </>
  );
}
