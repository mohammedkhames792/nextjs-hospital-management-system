"use client";

import { formatDistanceToNow } from "date-fns";
import {
  Activity as ActivityIcon,
  BedDouble,
  Building2,
  CalendarCheck,
  CircleDollarSign,
  FileText,
  Receipt,
  Stethoscope,
  UserCog,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DonutChart, GroupedBarChart, TrendAreaChart } from "@/components/charts/charts";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { Avatar, PageHeader, ProgressBar, StatCard, Tabs } from "@/components/ui/misc";
import { useDirectory } from "@/hooks/use-directory";
import { useHospitalStats } from "@/hooks/use-hospital-stats";
import { admissionsSeries, appointmentsSeries, revenueSeries, type RangeKey } from "@/lib/analytics";
import { formatCurrency, formatDate, formatTime, todayStr } from "@/lib/utils";
import { useActivityStore, useAppointmentsStore, useBillingStore, useCurrentUser, usePatientsStore } from "@/stores";
import type { Activity } from "@/types";

const KIND_ICON: Record<Activity["kind"], LucideIcon> = {
  patient: UserPlus,
  doctor: Stethoscope,
  appointment: CalendarCheck,
  department: Building2,
  bed: BedDouble,
  record: FileText,
  staff: UserCog,
  billing: Receipt,
  auth: ActivityIcon,
};

function greeting(): string {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function DashboardView() {
  const user = useCurrentUser();
  const stats = useHospitalStats();
  const dir = useDirectory();
  const patients = usePatientsStore((s) => s.items);
  const appointments = useAppointmentsStore((s) => s.items);
  const invoices = useBillingStore((s) => s.items);
  const activities = useActivityStore((s) => s.items);
  const [admissionRange, setAdmissionRange] = useState<RangeKey>("30d");

  const admissions = useMemo(() => admissionsSeries(patients, admissionRange), [patients, admissionRange]);
  const weekAppointments = useMemo(() => appointmentsSeries(appointments, "7d"), [appointments]);
  const revenue = useMemo(() => revenueSeries(invoices, "ytd"), [invoices]);
  const departmentData = useMemo(
    () =>
      dir.departments
        .map((d) => ({ name: d.name, value: patients.filter((p) => p.departmentId === d.id).length }))
        .filter((d) => d.value > 0),
    [dir.departments, patients],
  );
  const recentAdmissions = useMemo(() => [...patients].sort((a, b) => b.admissionDate.localeCompare(a.admissionDate) || b.createdAt.localeCompare(a.createdAt)).slice(0, 6), [patients]);
  const upcoming = useMemo(() => {
    const today = todayStr();
    const nowHM = new Date().toTimeString().slice(0, 5);
    return appointments
      .filter((a) => (a.status === "Scheduled" || a.status === "Confirmed") && (a.date > today || (a.date === today && a.time >= nowHM)))
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`))
      .slice(0, 6);
  }, [appointments]);

  const kpis = [
    { label: "Total Patients", value: stats.totalPatients, icon: <Users className="size-5" />, tone: "primary" as const, hint: `${stats.inpatients} currently admitted` },
    { label: "Total Doctors", value: stats.totalDoctors, icon: <Stethoscope className="size-5" />, tone: "secondary" as const, hint: `${stats.availableDoctors} available now` },
    { label: "Today's Appointments", value: stats.todayAppointments, icon: <CalendarCheck className="size-5" />, tone: "accent" as const, hint: `${stats.todayPending} still upcoming` },
    { label: "Available Beds", value: stats.availableBeds, icon: <BedDouble className="size-5" />, tone: "success" as const, hint: `of ${stats.totalBeds} total beds` },
    { label: "Occupied Beds", value: stats.occupiedBeds, icon: <BedDouble className="size-5" />, tone: "danger" as const, hint: `${stats.occupancyRate}% occupancy` },
    { label: "Departments", value: stats.totalDepartments, icon: <Building2 className="size-5" />, tone: "warning" as const, hint: `${stats.activeDepartments} active` },
    { label: "Monthly Revenue", value: formatCurrency(stats.monthlyRevenue, true), icon: <CircleDollarSign className="size-5" />, tone: "success" as const, hint: `${formatCurrency(stats.outstanding, true)} outstanding` },
    { label: "Admissions (30d)", value: admissionsSeries(patients, "30d").reduce((s, d) => s + d.Admissions, 0), icon: <UserPlus className="size-5" />, tone: "primary" as const, hint: "New patient admissions" },
  ];

  const indicators = [
    { label: "Bed occupancy", value: stats.occupancyRate, tone: stats.occupancyRate > 85 ? ("danger" as const) : ("primary" as const) },
    { label: "Appointment completion", value: stats.completionRate, tone: "success" as const },
    { label: "Invoice collection rate", value: stats.collectionRate, tone: "accent" as const },
    { label: "Doctor availability", value: stats.doctorAvailability, tone: "warning" as const },
    { label: "No-show rate", value: stats.noShowRate, tone: stats.noShowRate > 15 ? ("danger" as const) : ("success" as const) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title={`${greeting()}, ${user?.fullName.split(" ").slice(0, 2).join(" ") ?? "there"}`} description={`Here's what's happening across the hospital today — ${formatDate(todayStr(), "EEEE, MMMM d")}.`} />

      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k, i) => (
          <StatCard key={k.label} index={i} {...k} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Patient admission statistics"
            description="Admissions and discharged patients over time"
            action={
              <Tabs
                value={admissionRange}
                onChange={setAdmissionRange}
                tabs={[
                  { id: "7d", label: "7D" },
                  { id: "30d", label: "30D" },
                  { id: "90d", label: "90D" },
                  { id: "ytd", label: "YTD" },
                ]}
              />
            }
          />
          <div className="p-5 pt-4">
            <TrendAreaChart data={admissions} series={[{ key: "Admissions", color: "#6366F1" }, { key: "Discharges", color: "#22D3EE" }]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Department distribution" description="Patients by department" />
          <div className="p-5 pt-2">{departmentData.length ? <DonutChart data={departmentData} height={230} /> : <p className="py-16 text-center text-sm text-muted">No patients yet.</p>}</div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Appointment analytics" description="Last 7 days by outcome" />
          <div className="p-5 pt-4">
            <GroupedBarChart
              stacked
              data={weekAppointments}
              series={[
                { key: "Completed", color: "#10B981" },
                { key: "Upcoming", color: "#6366F1" },
                { key: "Cancelled", color: "#EF4444" },
                { key: "No Show", color: "#F59E0B" },
              ]}
            />
          </div>
        </Card>
        <Card>
          <CardHeader title="Revenue analytics" description="Billed vs. collected this year" />
          <div className="p-5 pt-4">
            <GroupedBarChart currency data={revenue} series={[{ key: "Billed", color: "#8B5CF6" }, { key: "Collected", color: "#22D3EE" }]} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader title="Hospital performance" description="Key indicators" />
          <ul className="space-y-5 p-5">
            {indicators.map((i) => (
              <li key={i.label}>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-muted">{i.label}</span>
                  <span className="font-semibold text-fg">{i.value}%</span>
                </div>
                <ProgressBar value={i.value} tone={i.tone} label={i.label} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className="xl:col-span-2">
          <CardHeader title="Recent patient admissions" action={<Link href="/patients" className="text-xs font-medium text-ink-primary hover:underline">View all</Link>} />
          <ul className="divide-y divide-line px-2 pb-2 pt-3">
            {recentAdmissions.map((p) => (
              <li key={p.id}>
                <Link href={`/patients/${p.id}`} className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-elevated">
                  <Avatar name={p.fullName} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-fg">{p.fullName}</p>
                    <p className="truncate text-xs text-muted">
                      {dir.departmentName(p.departmentId)} · {dir.doctorName(p.doctorId)}
                    </p>
                  </div>
                  <div className="hidden text-right text-xs text-muted sm:block">{formatDate(p.admissionDate)}</div>
                  <StatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Upcoming appointments" action={<Link href="/appointments" className="text-xs font-medium text-ink-primary hover:underline">Open calendar</Link>} />
          <ul className="divide-y divide-line px-2 pb-2 pt-3">
            {upcoming.length === 0 && <li className="px-3 py-10 text-center text-sm text-muted">No upcoming appointments.</li>}
            {upcoming.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-3 py-3">
                <div className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-elevated py-1.5 text-center">
                  <span className="text-[10px] font-semibold uppercase text-muted">{formatDate(a.date, "MMM")}</span>
                  <span className="text-lg font-semibold leading-tight text-fg">{formatDate(a.date, "d")}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{dir.patientName(a.patientId)}</p>
                  <p className="truncate text-xs text-muted">
                    {formatTime(a.time)} · {dir.doctorName(a.doctorId)} · {a.type}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Recent activities" description="Live feed of changes across the system" />
          <ul className="space-y-1 p-3">
            {activities.slice(0, 7).map((a) => {
              const Icon = KIND_ICON[a.kind];
              return (
                <li key={a.id} className="flex items-start gap-3 rounded-xl px-3 py-2.5">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-ink-primary">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-fg">{a.message}</p>
                    <p className="text-xs text-muted">{formatDistanceToNow(new Date(a.timestamp), { addSuffix: true })}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
