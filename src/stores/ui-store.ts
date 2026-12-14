import { create } from "zustand";
import { persist } from "zustand/middleware";
import { jsonStorage, registerHydrator } from "./create-entity-store";

export type Theme = "dark" | "light";

interface UIState {
  theme: Theme;
  sidebarCollapsed: boolean;
  readNotifications: string[];
  /** Runtime-only flags (not persisted) */
  hydrated: boolean;
  mobileNavOpen: boolean;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setMobileNav: (open: boolean) => void;
  markNotificationsRead: (ids: string[]) => void;
  setHydrated: (value: boolean) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      theme: "dark",
      sidebarCollapsed: false,
      readNotifications: [],
      hydrated: false,
      mobileNavOpen: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNav: (mobileNavOpen) => set({ mobileNavOpen }),
      markNotificationsRead: (ids) => set((s) => ({ readNotifications: Array.from(new Set([...s.readNotifications, ...ids])).slice(-200) })),
      setHydrated: (hydrated) => set({ hydrated }),
    }),
    {
      name: "hms.ui",
      version: 1,
      storage: jsonStorage,
      skipHydration: true,
      partialize: (s) =>
        ({ theme: s.theme, sidebarCollapsed: s.sidebarCollapsed, readNotifications: s.readNotifications }) as unknown as UIState,
    },
  ),
);
registerHydrator(() => useUIStore.persist.rehydrate());
