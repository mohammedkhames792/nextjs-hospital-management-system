"use client";

import { Activity, CalendarCheck, ShieldCheck, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { FullScreenLoader } from "@/components/layout/app-shell";
import { BrandMark } from "@/components/layout/sidebar";
import { useAuthStore, useUIStore } from "@/stores";

const HIGHLIGHTS = [
  { icon: Users, title: "Patient & doctor management", text: "Complete directories, profiles and interconnected records." },
  { icon: CalendarCheck, title: "Smart scheduling", text: "Calendar view with automatic conflict detection." },
  { icon: Activity, title: "Live hospital analytics", text: "Occupancy, revenue and admissions at a glance." },
];

export function AuthFrame({ children }: { children: ReactNode }) {
  const router = useRouter();
  const hydrated = useUIStore((s) => s.hydrated);
  const userId = useAuthStore((s) => s.userId);

  useEffect(() => {
    if (hydrated && userId) router.replace("/dashboard");
  }, [hydrated, userId, router]);

  if (!hydrated || userId) return <FullScreenLoader label={userId ? "Opening dashboard…" : "Loading…"} />;

  return (
    <div className="grid grid-cols-1 min-h-screen bg-bg lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden border-r border-line bg-sidebar p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-primary/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative">
          <BrandMark />
        </div>
        <div className="relative max-w-lg">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight text-fg">
            Run your hospital with <span className="bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">clarity and control.</span>
          </h2>
          <p className="mt-4 text-base text-muted">A unified workspace for patients, doctors, appointments, beds, billing and analytics.</p>
          <ul className="mt-10 space-y-5">
            {HIGHLIGHTS.map((h) => (
              <li key={h.title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-line bg-card text-ink-primary">
                  <h.icon className="size-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-fg">{h.title}</p>
                  <p className="text-sm text-muted">{h.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-muted">
          <ShieldCheck className="size-4 text-ink-success" /> Portfolio simulation · fictional data · stored locally in your browser
        </p>
      </aside>
      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <BrandMark />
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
