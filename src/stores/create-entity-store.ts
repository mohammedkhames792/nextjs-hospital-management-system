import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

/** localStorage wrapper that never throws (private mode, quota, SSR). */
export const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* storage unavailable or full - ignore */
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

export const jsonStorage = createJSONStorage(() => safeStorage);

type Hydrator = () => Promise<void> | void;
const hydrators: Hydrator[] = [];

export function registerHydrator(fn: Hydrator): void {
  hydrators.push(fn);
}

export async function hydrateAllStores(): Promise<void> {
  await Promise.all(hydrators.map((h) => Promise.resolve(h())));
}

export interface EntityState<T extends { id: string }> {
  items: T[];
  add: (item: T) => void;
  update: (id: string, patch: Partial<T>) => void;
  remove: (id: string) => void;
  removeWhere: (predicate: (item: T) => boolean) => void;
  patchWhere: (predicate: (item: T) => boolean, patch: Partial<T>) => void;
  reset: () => void;
}

/**
 * Creates a persisted CRUD store. Hydration is deferred (skipHydration) so that
 * server and first client render match; data is rehydrated after mount.
 */
export function createEntityStore<T extends { id: string }>(storageKey: string, seed: () => T[]) {
  const useStore = create<EntityState<T>>()(
    persist(
      (set) => ({
        items: seed(),
        add: (item) => set((s) => ({ items: [item, ...s.items] })),
        update: (id, patch) => set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
        remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
        removeWhere: (predicate) => set((s) => ({ items: s.items.filter((i) => !predicate(i)) })),
        patchWhere: (predicate, patch) => set((s) => ({ items: s.items.map((i) => (predicate(i) ? { ...i, ...patch } : i)) })),
        reset: () => set({ items: seed() }),
      }),
      {
        name: storageKey,
        version: 1,
        storage: jsonStorage,
        skipHydration: true,
        partialize: (s) => ({ items: s.items }) as unknown as EntityState<T>,
      },
    ),
  );
  registerHydrator(() => useStore.persist.rehydrate());
  return useStore;
}
