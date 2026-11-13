import type { AppState } from "@/lib/types";
import { createSeedState, STATE_VERSION } from "./seed";

/**
 * A minimal external store (React's useSyncExternalStore contract) persisted
 * to localStorage. It is the single source of truth for app data until a
 * backend exists; swapping it for API calls only touches this folder.
 *
 * On the server and during hydration the snapshot is `null`, so client-only
 * data never causes a hydration mismatch. Components render a skeleton until
 * the browser snapshot is available.
 */

const STORAGE_KEY = "obalist:state";

type Listener = () => void;

let state: AppState | null = null;
const listeners = new Set<Listener>();

function load(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch {
    // Corrupt or unavailable storage: fall through to fresh seed data.
  }
  const seeded = createSeedState(new Date());
  persist(seeded);
  return seeded;
}

function persist(next: AppState) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked (private mode). Keep working in memory.
  }
}

function emit() {
  for (const listener of listeners) listener();
}

export function getSnapshot(): AppState {
  state ??= load();
  return state;
}

export function getServerSnapshot(): AppState | null {
  return null;
}

export function subscribe(listener: Listener) {
  listeners.add(listener);

  // Keep multiple open tabs in sync.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      state = JSON.parse(event.newValue) as AppState;
      emit();
    } catch {
      /* ignore malformed writes from other tabs */
    }
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Applies an immutable update, persists it, and notifies subscribers. */
export function setState(update: (current: AppState) => AppState) {
  const next = update(getSnapshot());
  if (next === state) return;
  state = next;
  persist(next);
  emit();
}

export function resetState() {
  state = createSeedState(new Date());
  persist(state);
  emit();
}
