import { addDays, differenceInCalendarDays, eachMonthOfInterval, format, startOfYear, subDays } from "date-fns";
import { invoiceTotal } from "@/lib/billing";
import type { Appointment, Invoice, Patient } from "@/types";

export type RangeKey = "7d" | "30d" | "90d" | "ytd";

export const RANGE_OPTIONS: { id: RangeKey; label: string }[] = [
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "90d", label: "Last 90 Days" },
  { id: "ytd", label: "This Year" },
];

const iso = (d: Date) => format(d, "yyyy-MM-dd");

export function rangeBounds(range: RangeKey): { start: string; end: string } {
  const today = new Date();
  const end = iso(today);
  if (range === "ytd") return { start: iso(startOfYear(today)), end };
  const days = range === "7d" ? 6 : range === "30d" ? 29 : 89;
  return { start: iso(subDays(today, days)), end };
}

export interface Bucket {
  label: string;
  start: string;
  end: string;
}

export function buildBuckets(range: RangeKey): Bucket[] {
  const { start, end } = rangeBounds(range);
  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);
  if (range === "ytd") {
    return eachMonthOfInterval({ start: startDate, end: endDate }).map((m) => {
      const s = iso(m);
      const next = new Date(m.getFullYear(), m.getMonth() + 1, 0);
      return { label: format(m, "MMM"), start: s, end: iso(next) };
    });
  }
  if (range === "90d") {
    const buckets: Bucket[] = [];
    let cursor = startDate;
    while (cursor <= endDate) {
      const bucketEnd = addDays(cursor, 6) > endDate ? endDate : addDays(cursor, 6);
      buckets.push({ label: format(cursor, "MMM d"), start: iso(cursor), end: iso(bucketEnd) });
      cursor = addDays(cursor, 7);
    }
    return buckets;
  }
  const total = differenceInCalendarDays(endDate, startDate) + 1;
  return Array.from({ length: total }, (_, i) => {
    const d = addDays(startDate, i);
    return { label: format(d, range === "7d" ? "EEE" : "MMM d"), start: iso(d), end: iso(d) };
  });
}

export const inBucket = (date: string, b: Bucket) => date >= b.start && date <= b.end;
export const inRange = (date: string, range: RangeKey) => {
  const { start, end } = rangeBounds(range);
  return date >= start && date <= end;
};

export function admissionsSeries(patients: Patient[], range: RangeKey) {
  return buildBuckets(range).map((b) => ({
    label: b.label,
    Admissions: patients.filter((p) => inBucket(p.admissionDate, b)).length,
    Discharges: patients.filter((p) => p.status === "Discharged" && inBucket(p.dischargedAt ?? p.admissionDate, b)).length,
  }));
}

export function appointmentsSeries(appointments: Appointment[], range: RangeKey) {
  return buildBuckets(range).map((b) => {
    const list = appointments.filter((a) => inBucket(a.date, b));
    return {
      label: b.label,
      Completed: list.filter((a) => a.status === "Completed").length,
      Upcoming: list.filter((a) => a.status === "Scheduled" || a.status === "Confirmed").length,
      Cancelled: list.filter((a) => a.status === "Cancelled").length,
      "No Show": list.filter((a) => a.status === "No Show").length,
    };
  });
}

export function revenueSeries(invoices: Invoice[], range: RangeKey) {
  const payments = invoices.flatMap((i) => i.payments);
  return buildBuckets(range).map((b) => ({
    label: b.label,
    Collected: Math.round(payments.filter((p) => inBucket(p.date, b)).reduce((s, p) => s + p.amount, 0)),
    Billed: Math.round(invoices.filter((i) => inBucket(i.issueDate, b)).reduce((s, i) => s + invoiceTotal(i), 0)),
  }));
}
