"use client";

import { AnimatePresence, motion } from "framer-motion";
import { CalendarCheck, CornerDownLeft, FileText, Receipt, Search, Stethoscope, Users, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NAV_SECTIONS } from "@/constants/navigation";
import { useDialog } from "@/hooks/use-dialog";
import { useDirectory } from "@/hooks/use-directory";
import { cn, formatDate, formatTime } from "@/lib/utils";
import { useAppointmentsStore, useBillingStore } from "@/stores";

interface Hit {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  href: string;
  icon: LucideIcon;
}

export function GlobalSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogId = useDialog(open, () => setOpen(false), panelRef);
  const dir = useDirectory();
  const appointments = useAppointmentsStore((s) => s.items);
  const invoices = useBillingStore((s) => s.items);
  // Only rendered after hydration (inside the authenticated shell), so reading `navigator` here is safe.
  const shortcut = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Keep the highlighted result visible while navigating with the arrow keys.
  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    const pages: Hit[] = NAV_SECTIONS.flatMap((s) => s.items).map((i) => ({ id: `page-${i.href}`, group: "Pages", title: i.label, subtitle: "Go to page", href: i.href, icon: i.icon }));
    if (!q) return pages.slice(0, 6);
    const out: Hit[] = pages.filter((p) => p.title.toLowerCase().includes(q)).slice(0, 3);
    dir.patients
      .filter((p) => `${p.fullName} ${p.id} ${p.phone} ${p.email}`.toLowerCase().includes(q))
      .slice(0, 5)
      .forEach((p) => out.push({ id: p.id, group: "Patients", title: p.fullName, subtitle: `${p.id} · ${p.status}`, href: `/patients/${p.id}`, icon: Users }));
    dir.doctors
      .filter((d) => `${d.fullName} ${d.specialization} ${d.id}`.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((d) => out.push({ id: d.id, group: "Doctors", title: d.fullName, subtitle: d.specialization, href: `/doctors/${d.id}`, icon: Stethoscope }));
    appointments
      .filter((a) => `${a.id} ${a.reason} ${dir.patientName(a.patientId)}`.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((a) => out.push({ id: a.id, group: "Appointments", title: `${a.id} · ${dir.patientName(a.patientId)}`, subtitle: `${formatDate(a.date)} at ${formatTime(a.time)} · ${a.status}`, href: "/appointments", icon: CalendarCheck }));
    invoices
      .filter((i) => `${i.id} ${dir.patientName(i.patientId)}`.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((i) => out.push({ id: i.id, group: "Invoices", title: `${i.id} · ${dir.patientName(i.patientId)}`, subtitle: `Issued ${formatDate(i.issueDate)}`, href: "/billing", icon: Receipt }));
    return out;
  }, [query, dir, appointments, invoices]);

  const go = (hit: Hit) => {
    setOpen(false);
    setQuery("");
    router.push(hit.href);
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, hits.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && hits[active]) {
      go(hits[active]);
    }
  };

  let lastGroup = "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open global search"
        aria-haspopup="dialog"
        className="flex h-10 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm text-muted transition hover:border-primary/50 sm:w-60 md:w-72 xl:w-96"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 truncate text-left sm:inline">Search patients, doctors, invoices…</span>
        <kbd className="hidden rounded border border-line bg-card px-1.5 py-0.5 text-[10px] font-medium sm:inline">{shortcut}</kbd>
      </button>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <div className="fixed inset-0 z-[80] flex items-start justify-center p-4 pt-[10vh]">
                <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
                <motion.div
                  ref={panelRef}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Global search"
                  data-modal-id={dialogId}
                  tabIndex={-1}
                  initial={{ opacity: 0, y: -16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-card shadow-2xl outline-hidden"
                >
                  <div className="flex items-center gap-3 border-b border-line px-4">
                    <Search className="size-4 text-muted" aria-hidden />
                    <input
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setActive(0);
                      }}
                      onKeyDown={onInputKey}
                      placeholder="Search patients, doctors, appointments, invoices…"
                      aria-label="Search"
                      className="h-14 flex-1 bg-transparent text-sm text-fg outline-hidden placeholder:text-muted"
                    />
                    <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">Esc</kbd>
                  </div>
                  <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2">
                    {hits.length === 0 ? (
                      <p className="px-4 py-10 text-center text-sm text-muted" role="status">
                        No results for “{query}”.
                      </p>
                    ) : (
                      hits.map((hit, i) => {
                        const showGroup = hit.group !== lastGroup;
                        lastGroup = hit.group;
                        return (
                          <div key={`${hit.group}-${hit.id}`}>
                            {showGroup && <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-muted">{hit.group}</p>}
                            <button
                              type="button"
                              data-active={i === active}
                              onClick={() => go(hit)}
                              onMouseEnter={() => setActive(i)}
                              className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition", i === active ? "bg-primary/15" : "hover:bg-elevated")}
                            >
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-ink-primary">
                                <hit.icon className="size-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-medium text-fg">{hit.title}</span>
                                <span className="block truncate text-xs text-muted">{hit.subtitle}</span>
                              </span>
                              {i === active && <CornerDownLeft className="size-4 text-muted" />}
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="flex items-center gap-2 border-t border-line px-4 py-2 text-[11px] text-muted">
                    <FileText className="size-3" /> Use ↑ ↓ to navigate, Enter to open
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
