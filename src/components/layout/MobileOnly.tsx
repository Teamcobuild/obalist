import { DeviceMobile } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

/**
 * ObaList is mobile-only for now. From the `md` breakpoint up, the app is
 * replaced with a prompt to switch devices. Pure CSS, so no layout shift and
 * no client JavaScript.
 */
export function MobileOnly({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="flex min-h-dvh flex-1 flex-col md:hidden">{children}</div>
      <main
        className="hidden min-h-dvh flex-1 items-center justify-center bg-canvas px-6 py-12 text-center md:flex"
        aria-labelledby="mobile-only-title"
      >
        <div className="w-full max-w-md rounded-3xl bg-surface p-10">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary-soft text-primary-strong">
            <DeviceMobile size={28} weight="duotone" />
          </div>
          <h1 id="mobile-only-title" className="mt-5 text-2xl font-bold">
            ObaList is designed for your phone
          </h1>
          <p className="mt-3 text-base leading-7 text-ink-soft">
            Switch to a mobile device to plan your shopping list, track spending,
            and manage your market runs.
          </p>
        </div>
      </main>
    </>
  );
}
