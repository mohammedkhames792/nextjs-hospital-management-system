"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { hydrateAllStores, useUIStore } from "@/stores";

export function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, refetchOnWindowFocus: false }, mutations: { retry: false } } }),
  );
  const theme = useUIStore((s) => s.theme);
  const hydrated = useUIStore((s) => s.hydrated);

  // Rehydrate every persisted store after mount (prevents SSR/CSR mismatches).
  useEffect(() => {
    let cancelled = false;
    hydrateAllStores()
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) useUIStore.getState().setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep other tabs in sync with persisted data.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key && e.key.startsWith("hms.") && e.key !== "hms.session") void hydrateAllStores();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme, hydrated]);

  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        {children}
        <Toaster theme={theme} position="top-right" richColors closeButton toastOptions={{ classNames: { toast: "!border !border-line" } }} />
      </MotionConfig>
    </QueryClientProvider>
  );
}
