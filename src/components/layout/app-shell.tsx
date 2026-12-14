"use client";

import { HeartPulse } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAuthStore, useUIStore } from "@/stores";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

export function FullScreenLoader({ label = "Loading workspace…" }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg" role="status" aria-live="polite">
      <span className="flex size-14 animate-pulse items-center justify-center rounded-2xl bg-gradient-to-br from-primary via-secondary to-accent text-white shadow-xl shadow-primary/30">
        <HeartPulse className="size-7" />
      </span>
      <p className="text-sm text-muted">{label}</p>
    </div>
  );
}

/** Protects dashboard routes: unauthenticated visitors are redirected to /login. */
export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const hydrated = useUIStore((s) => s.hydrated);
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const userId = useAuthStore((s) => s.userId);

  useEffect(() => {
    if (hydrated && !userId) router.replace("/login");
  }, [hydrated, userId, router]);

  if (!hydrated || !userId) return <FullScreenLoader label={hydrated ? "Redirecting to sign in…" : "Loading workspace…"} />;

  return (
    <div className="min-h-screen bg-bg">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <Sidebar />
      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-64")}>
        <Topbar />
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1500px] flex-1 space-y-6 px-4 py-6 outline-hidden sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="border-t border-line px-6 py-4 text-center text-xs text-muted">
          MediCore HMS is a portfolio simulation. All patients, records and invoices are fictional and stored only in your browser.
        </footer>
      </div>
    </div>
  );
}
