"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, ChevronDown, ChevronRight, Home, LogOut, Menu, Moon, Sun, UserCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/misc";
import { BREADCRUMB_LABELS } from "@/constants/navigation";
import { TONE_DOT } from "@/constants/status";
import { useNotifications } from "@/hooks/use-notifications";
import { cn } from "@/lib/utils";
import { useAuthStore, useCurrentUser, useUIStore } from "@/stores";
import { GlobalSearch } from "./global-search";

function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm md:flex">
      <Link href="/dashboard" aria-label="Dashboard" className="text-muted transition hover:text-fg">
        <Home className="size-4" />
      </Link>
      {segments.map((seg, i) => {
        const href = `/${segments.slice(0, i + 1).join("/")}`;
        const label = BREADCRUMB_LABELS[seg] ?? seg.toUpperCase();
        const last = i === segments.length - 1;
        return (
          <span key={href} className="flex items-center gap-1.5">
            <ChevronRight className="size-3.5 text-muted/60" />
            {last ? (
              <span aria-current="page" className="truncate font-medium text-fg">
                {label}
              </span>
            ) : (
              <Link href={href} className="text-muted transition hover:text-fg">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

function Popover({ trigger, children, align = "right" }: { trigger: (open: boolean, toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (target: EventTarget | null) => !ref.current?.contains(target as Node);
    const onDown = (e: MouseEvent) => {
      if (outside(e.target)) setOpen(false);
    };
    // Tabbing out of the menu closes it, like clicking elsewhere.
    const onFocusIn = (e: FocusEvent) => {
      if (outside(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      ref.current?.querySelector<HTMLElement>("button")?.focus(); // back to the trigger
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {trigger(open, () => setOpen((o) => !o))}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className={cn("absolute top-full z-50 mt-2 rounded-xl border border-line bg-card shadow-2xl", align === "right" ? "right-0" : "left-0")}
          >
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NotificationsMenu() {
  const { items, unread } = useNotifications();
  const markRead = useUIStore((s) => s.markNotificationsRead);
  const router = useRouter();
  return (
    <Popover
      trigger={(open, toggle) => (
        <button
          type="button"
          onClick={toggle}
          aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
          aria-expanded={open}
          className="relative inline-flex size-10 items-center justify-center rounded-lg text-muted transition hover:bg-elevated hover:text-fg"
        >
          <Bell className="size-5" />
          {unread > 0 && <span className="absolute right-1.5 top-1.5 flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white">{unread}</span>}
        </button>
      )}
    >
      {(close) => (
        <div className="w-[min(22rem,calc(100vw-2rem))]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold text-fg">Notifications</p>
            <button
              type="button"
              disabled={unread === 0}
              onClick={() => {
                markRead(items.map((n) => n.id));
                toast.success("All notifications marked as read");
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-primary hover:underline disabled:opacity-40"
            >
              <CheckCheck className="size-3.5" /> Mark all read
            </button>
          </div>
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-8 text-center text-sm text-muted">You&apos;re all caught up.</li>}
            {items.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    markRead([n.id]);
                    close();
                    router.push(n.href);
                  }}
                  className="flex w-full gap-3 px-4 py-3 text-left transition hover:bg-elevated"
                >
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.read ? "bg-line" : TONE_DOT[n.tone])} />
                  <span className="min-w-0">
                    <span className={cn("block text-sm", n.read ? "text-muted" : "font-medium text-fg")}>{n.title}</span>
                    <span className="block text-xs text-muted">{n.detail}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Popover>
  );
}

function UserMenu() {
  const user = useCurrentUser();
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  if (!user) return null;
  return (
    <Popover
      trigger={(open, toggle) => (
        <button type="button" onClick={toggle} aria-expanded={open} aria-label="Open user menu" className="flex items-center gap-2 rounded-lg p-1 pr-2 transition hover:bg-elevated">
          <Avatar name={user.fullName} src={user.avatar} size="sm" />
          <span className="hidden text-left leading-tight xl:block">
            <span className="block max-w-32 truncate text-sm font-medium text-fg">{user.fullName}</span>
            <span className="block max-w-32 truncate text-[11px] text-muted">{user.role}</span>
          </span>
          <ChevronDown className="hidden size-4 text-muted xl:block" />
        </button>
      )}
    >
      {(close) => (
        <div className="w-64 p-1.5">
          <div className="flex items-center gap-3 border-b border-line px-3 py-3">
            <Avatar name={user.fullName} src={user.avatar} />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-fg">{user.fullName}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>
          <Link href="/profile" onClick={close} className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-fg transition hover:bg-elevated">
            <UserCircle className="size-4 text-muted" /> Profile &amp; settings
          </Link>
          <button
            type="button"
            onClick={() => {
              close();
              logout();
              toast.success("You have been signed out");
              router.replace("/login");
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-ink-danger transition hover:bg-danger/10"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>
      )}
    </Popover>
  );
}

export function Topbar() {
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const setMobile = useUIStore((s) => s.setMobileNav);
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line bg-bg/80 px-3 backdrop-blur-xl sm:gap-3 sm:px-6">
      <button type="button" onClick={() => setMobile(true)} aria-label="Open navigation" className="inline-flex size-10 items-center justify-center rounded-lg text-muted hover:bg-elevated hover:text-fg lg:hidden">
        <Menu className="size-5" />
      </button>
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <GlobalSearch />
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          className="inline-flex size-10 items-center justify-center rounded-lg text-muted transition hover:bg-elevated hover:text-fg"
        >
          {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
        </button>
        <NotificationsMenu />
        <UserMenu />
      </div>
    </header>
  );
}
