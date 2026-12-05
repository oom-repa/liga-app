"use client";

import { useCallback, useSyncExternalStore } from "react";

// Stav uložený v localStorage (rozepsaný zápis přežije zavření prohlížeče i výpadek sítě).
// Čte se přes useSyncExternalStore; parsovaná hodnota se kešuje podle surového textu.
const cache = new Map<string, { raw: string; value: unknown }>();

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function useLocalState<T>(key: string, initial: T): [T, (next: T) => void] {
  const value = useSyncExternalStore(
    subscribe,
    () => {
      const raw = localStorage.getItem(key);
      if (raw === null) return initial;
      const hit = cache.get(key);
      if (hit?.raw === raw) return hit.value as T;
      const value = JSON.parse(raw) as T;
      cache.set(key, { raw, value });
      return value;
    },
    () => initial,
  );
  const set = useCallback(
    (next: T) => {
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new StorageEvent("storage", { key }));
    },
    [key],
  );
  return [value, set];
}
