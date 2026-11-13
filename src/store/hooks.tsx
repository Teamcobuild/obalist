"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { AppState } from "@/lib/types";
import { getServerSnapshot, getSnapshot, subscribe } from "./store";

const StoreContext = createContext<AppState | null>(null);

/**
 * Renders `fallback` on the server and during hydration, then its children
 * once client data is available. Anything below it can call `useAppState()`.
 */
export function StoreGate({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback: ReactNode;
}) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  if (!state) return fallback;
  return <StoreContext value={state}>{children}</StoreContext>;
}

export function useAppState(): AppState {
  const state = useContext(StoreContext);
  if (!state) {
    throw new Error("useAppState must be used inside <StoreGate>");
  }
  return state;
}
