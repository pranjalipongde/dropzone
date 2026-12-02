"use client";

import { useEffect, useState } from "react";

// Anything that looks like a Zustand store with the persist middleware attached
type PersistedStore = {
  persist: {
    hasHydrated: () => boolean;
    onFinishHydration: (fn: (state: any) => void) => () => void;
  };
};

// Returns true once the store has loaded its data from localStorage
export function useHydrated(store: PersistedStore) {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (store.persist.hasHydrated()) setHydrated(true);
    // onFinishHydration returns an unsubscribe function, used as the cleanup
    return store.persist.onFinishHydration(() => setHydrated(true));
  }, [store]);

  return hydrated;
}
