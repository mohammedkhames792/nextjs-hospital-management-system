"use client";

import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import { cn, initials } from "@/lib/utils";
import { controlClass } from "./field";

const AVATAR_TONES = [
  "from-indigo-500 to-violet-500",
  "from-cyan-500 to-blue-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-pink-500 to-rose-500",
  "from-fuchsia-500 to-purple-500",
];

export function Avatar({ name, src, size = "md", className }: { name: string; src?: string | null; size?: "sm" | "md" | "lg" | "xl"; className?: string }) {
  const sizes = { sm: "size-8 text-[11px]", md: "size-10 text-sm", lg: "size-14 text-lg", xl: "size-24 text-3xl" };
  const hash = Array.from(name).reduce((a, c) => a + c.charCodeAt(0), 0);
  if (src) {
    // Decorative: the person's name is always rendered next to the avatar.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("shrink-0 rounded-full object-cover", sizes[size], className)} />;
  }
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white", AVATAR_TONES[hash % AVATAR_TONES.length], sizes[size], className)}
    >
      {initials(name) || "?"}
    </span>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-line bg-card/60 px-6 py-14 text-center">
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-elevated text-muted">{icon}</span>
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  tone = "primary",
  hint,
  index = 0,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: "primary" | "secondary" | "accent" | "success" | "warning" | "danger";
  hint?: ReactNode;
  index?: number;
}) {
  const tones = {
    primary: "bg-primary/15 text-ink-primary",
    secondary: "bg-secondary/15 text-ink-secondary",
    accent: "bg-accent/15 text-ink-info",
    success: "bg-success/15 text-ink-success",
    warning: "bg-warning/15 text-ink-warning",
    danger: "bg-danger/15 text-ink-danger",
  };
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      className="@container rounded-2xl border border-line bg-card p-4 shadow-card sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-muted">{label}</p>
          <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-fg @max-[10rem]:text-xl">{value}</p>
        </div>
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl @max-[10rem]:hidden", tones[tone])}>{icon}</span>
      </div>
      {hint && <p className="mt-3 text-xs text-muted">{hint}</p>}
    </motion.div>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(controlClass, "h-10 pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden")}
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-muted hover:text-fg">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function FilterBar({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">{children}</div>;
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  // Roving tabindex + arrow keys, as per the WAI-ARIA tabs pattern.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((t) => t.id === value);
    const next =
      e.key === "ArrowRight" ? (index + 1) % tabs.length : e.key === "ArrowLeft" ? (index - 1 + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (next === -1) return;
    e.preventDefault();
    onChange(tabs[next].id);
    e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div role="tablist" onKeyDown={onKeyDown} className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-card p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          tabIndex={value === tab.id ? 0 : -1}
          onClick={() => onChange(tab.id)}
          className={cn(
            "inline-flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition",
            value === tab.id ? "bg-gradient-to-r from-primary to-secondary text-white shadow" : "text-muted hover:text-fg",
          )}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span className={cn("rounded-full px-1.5 text-[11px]", value === tab.id ? "bg-white/20" : "bg-elevated")}>{tab.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ value, tone = "primary", className, label }: { value: number; tone?: "primary" | "success" | "warning" | "danger" | "accent"; className?: string; label: string }) {
  const colors = { primary: "bg-primary", success: "bg-success", warning: "bg-warning", danger: "bg-danger", accent: "bg-accent" };
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-elevated", className)} role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div className={cn("h-full rounded-full", colors[tone])} initial={{ width: 0 }} animate={{ width: `${Math.min(100, Math.max(0, value))}%` }} transition={{ duration: 0.6 }} />
    </div>
  );
}

export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm text-fg">{children || "—"}</dd>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning" | "danger"; children: ReactNode }) {
  const tones = {
    info: "border-accent/30 bg-accent/10 text-ink-info",
    warning: "border-warning/30 bg-warning/10 text-ink-warning",
    danger: "border-danger/30 bg-danger/10 text-ink-danger",
  };
  return <div className={cn("rounded-xl border px-4 py-3 text-xs leading-relaxed", tones[tone])}>{children}</div>;
}
