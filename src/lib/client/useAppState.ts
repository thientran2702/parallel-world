"use client";
import { useEffect, useSyncExternalStore } from "react";
import { getState, hydrate, subscribe } from "./store";

/** Returns null until localStorage has been read (avoids SSR/hydration mismatches). */
export function useAppState() {
  const s = useSyncExternalStore(subscribe, getState, () => null);
  useEffect(() => { hydrate(); }, []);
  return s;
}
