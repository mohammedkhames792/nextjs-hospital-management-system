import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getSeed } from "@/lib/mock-data";
import { uid } from "@/lib/utils";
import type { Activity } from "@/types";
import { jsonStorage, registerHydrator } from "./create-entity-store";

interface ActivityState {
  items: Activity[];
  log: (message: string, kind: Activity["kind"]) => void;
}

export const useActivityStore = create<ActivityState>()(
  persist(
    (set) => ({
      items: getSeed().activities,
      log: (message, kind) =>
        set((s) => ({
          items: [{ id: uid("ACT"), message, kind, timestamp: new Date().toISOString() }, ...s.items].slice(0, 60),
        })),
    }),
    {
      name: "hms.activity",
      version: 1,
      storage: jsonStorage,
      skipHydration: true,
      partialize: (s) => ({ items: s.items }) as unknown as ActivityState,
    },
  ),
);
registerHydrator(() => useActivityStore.persist.rehydrate());

export function logActivity(message: string, kind: Activity["kind"]): void {
  useActivityStore.getState().log(message, kind);
}
