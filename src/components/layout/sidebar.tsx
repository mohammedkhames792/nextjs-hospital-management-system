"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronsLeft, ChevronsRight, HeartPulse, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { NAV_SECTIONS } from "@/constants/navigation";
import { useDialog } from "@/hooks/use-dialog";
import { cn } from "@/lib/utils";
import { useUIStore } from "@/stores";

export function BrandMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-3" aria-label="MediCore HMS home">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-secondary to-accent text-white shadow-lg shadow-primary/30">
        <HeartPulse className="size-5" />
      </span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-base font-semibold tracking-tight text-fg">MediCore</span>
          <span className="block text-[11px] font-medium uppercase tracking-[0.18em] text-muted">Hospital HMS</span>
        </span>
      )}
    </Link>
  );
}

function SidebarNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {NAV_SECTIONS.map((section) => (
        <div key={section.title}>
          {!collapsed && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">{section.title}</p>}
          <ul className="space-y-1">
            {section.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition",
                      collapsed && "justify-center px-0",
                      active ? "bg-gradient-to-r from-primary/20 to-secondary/10 text-fg" : "text-muted hover:bg-elevated hover:text-fg",
                    )}
                  >
                    {active && <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-primary to-accent" />}
                    <item.icon className={cn("size-5 shrink-0", active ? "text-ink-primary" : "")} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SimulationNotice({ collapsed }: { collapsed: boolean }) {
  if (collapsed) {
    return (
      <div className="flex justify-center px-3 pb-3" title="Portfolio simulation — fictional data only">
        <ShieldAlert className="size-5 text-ink-warning" />
      </div>
    );
  }
  return (
    <div className="mx-3 mb-3 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-ink-warning">
      <p className="font-semibold">Portfolio simulation</p>
      <p className="mt-0.5 opacity-90">Fictional demo data stored in your browser. Not a real clinical system.</p>
    </div>
  );
}

export function Sidebar() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggle = useUIStore((s) => s.toggleSidebar);
  const mobileOpen = useUIStore((s) => s.mobileNavOpen);
  const setMobile = useUIStore((s) => s.setMobileNav);
  const drawerRef = useRef<HTMLElement>(null);
  const drawerId = useDialog(mobileOpen, () => setMobile(false), drawerRef);

  // The drawer only exists below the `lg` breakpoint: close it when the viewport grows to the desktop layout.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobile(false);
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, [setMobile]);

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-sidebar transition-[width] duration-300 lg:flex",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <div className={cn("flex h-16 items-center border-b border-line", collapsed ? "justify-center" : "px-5")}>
          <BrandMark collapsed={collapsed} />
        </div>
        <SidebarNav collapsed={collapsed} />
        <SimulationNotice collapsed={collapsed} />
        <button
          type="button"
          onClick={toggle}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="flex h-12 items-center justify-center gap-2 border-t border-line text-xs font-medium text-muted transition hover:text-fg"
        >
          {collapsed ? <ChevronsRight className="size-4" /> : <><ChevronsLeft className="size-4" /> Collapse</>}
        </button>
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              data-modal-id={drawerId}
              tabIndex={-1}
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-sidebar outline-hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <BrandMark />
                <button type="button" data-autofocus onClick={() => setMobile(false)} aria-label="Close navigation" className="inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-fg">
                  <X className="size-5" />
                </button>
              </div>
              <SidebarNav collapsed={false} onNavigate={() => setMobile(false)} />
              <SimulationNotice collapsed={false} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
