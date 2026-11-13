import type { ReactNode } from "react";
import { BottomNav } from "@/components/layout/BottomNav";

/** Tab roots: content scrolls above a fixed bottom navigation bar. */
export default function TabsLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="flex flex-1 flex-col pb-[calc(5rem+env(safe-area-inset-bottom))]">
        {children}
      </div>
      <BottomNav />
    </>
  );
}
