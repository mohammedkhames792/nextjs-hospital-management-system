"use client";

import { useMemo } from "react";
import { invoiceStatus } from "@/lib/billing";
import { todayStr } from "@/lib/utils";
import { useActivityStore, useAppointmentsStore, useBedsStore, useBillingStore, usePatientsStore, useUIStore } from "@/stores";
import type { Tone } from "@/constants/status";

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  tone: Tone;
  read: boolean;
}

export function useNotifications() {
  const patients = usePatientsStore((s) => s.items);
  const invoices = useBillingStore((s) => s.items);
  const appointments = useAppointmentsStore((s) => s.items);
  const beds = useBedsStore((s) => s.items);
  const activities = useActivityStore((s) => s.items);
  const readIds = useUIStore((s) => s.readNotifications);

  return useMemo(() => {
    const today = todayStr();
    const list: Omit<NotificationItem, "read">[] = [];
    patients
      .filter((p) => p.status === "Critical")
      .slice(0, 3)
      .forEach((p) => list.push({ id: `crit-${p.id}`, title: "Critical patient", detail: `${p.fullName} requires close monitoring.`, href: `/patients/${p.id}`, tone: "danger" }));
    const overdue = invoices.filter((i) => invoiceStatus(i) === "Overdue");
    if (overdue.length > 0) {
      list.push({ id: `overdue-${overdue.length}`, title: "Overdue invoices", detail: `${overdue.length} invoice(s) are past their due date.`, href: "/billing", tone: "warning" });
    }
    const pendingToday = appointments.filter((a) => a.date === today && (a.status === "Scheduled" || a.status === "Confirmed"));
    if (pendingToday.length > 0) {
      list.push({ id: `today-${today}-${pendingToday.length}`, title: "Appointments today", detail: `${pendingToday.length} upcoming appointment(s) still to attend.`, href: "/appointments", tone: "info" });
    }
    beds
      .filter((b) => b.status === "Maintenance")
      .slice(0, 2)
      .forEach((b) => list.push({ id: `maint-${b.id}`, title: "Bed under maintenance", detail: `Room ${b.roomNumber} · ${b.label} is out of service.`, href: "/beds", tone: "neutral" }));
    activities.slice(0, 4).forEach((a) => list.push({ id: `act-${a.id}`, title: "Recent activity", detail: a.message, href: "/dashboard", tone: "primary" }));

    const items: NotificationItem[] = list.map((n) => ({ ...n, read: readIds.includes(n.id) }));
    return { items, unread: items.filter((n) => !n.read).length };
  }, [patients, invoices, appointments, beds, activities, readIds]);
}
