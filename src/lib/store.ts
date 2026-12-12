"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

// Tiny localStorage-backed store shared by every component, so changes show up everywhere at once.
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

export function readRaw(key: string): string {
  try { return localStorage.getItem(key) ?? ""; } catch { return ""; }
}

export function writeRaw(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  listeners.forEach((l) => l());
}

// `fallback` must be a stable value (a module constant or a primitive).
export function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => "");
  const value = useMemo(() => {
    if (!raw) return fallback;
    try { return JSON.parse(raw) as T; } catch { return fallback; }
  }, [raw, fallback]);
  const set = useCallback((v: T) => writeRaw(key, JSON.stringify(v)), [key]);
  return [value, set];
}

// False while rendering on the server and during hydration, true afterwards.
// Use it before showing anything that depends on the clock or on saved data.
export function useHydrated(): boolean {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}
