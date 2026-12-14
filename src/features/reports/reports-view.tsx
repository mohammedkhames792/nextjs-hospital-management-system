"use client";

import { Activity, BedDouble, CalendarCheck, CircleDollarSign, Download, Users } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { DonutChart, GroupedBarChart, HorizontalBarChart, TrendAreaChart } from "@/components/charts/charts";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageHeader, StatCard, Tabs } from "@/components/ui/misc";
import { useDirectory } from "@/hooks/use-directory";
import { admissionsSeries, appointmentsSeries, inRange, RANGE_OPTIONS, revenueSeries, type RangeKey } from "@/lib/analytics";
import { invoiceBalance, invoicePaid, invoiceTotal } from "@/lib/billing";
import { exportCsv } from "@/lib/csv";
import { calcAge, formatCurrency, percent } from "@/lib/utils";
import { useAppointmentsStore, useBedsStore, useBillingStore, usePatientsStore } from "@/stores";

function Section({ title, description, onExport, children, className }: { title: string; description: string; onExport?: () => void; children: ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader
        title={title}
        description={description}
        action={
          onExport && (
            <Button size="sm" variant="secondary" icon={<Download className="size-3.5" />} onClick={onExport}>
              CSV
            </Button>
          )
        }
      />
      <div className="p-5 pt-4">{children}</div>
    </Card>
  );
}

const countBy = <T,>(list: T[], key: (item: T) => string) => {
  const map = new Map<string, number>();
  list.forEach((item) => map.set(key(item), (map.get(key(item)) ?? 0) + 1));
  return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
};

export function ReportsView() {
  const patients = usePatientsStore((s) => s.items);
  const appointments = useAppointmentsStore((s) => s.items);
  const beds = useBedsStore((s) => s.items);
  const invoices = useBillingStore((s) => s.items);
  const dir = useDirectory();
  const [range, setRange] = useState<RangeKey>("30d");
  const rangeLabel = RANGE_OPTIONS.find((r) => r.id === range)?.label ?? "";

  const data = useMemo(() => {
    const rangePatients = patients.filter((p) => inRange(p.admissionDate, range));
    const rangeAppts = appointments.filter((a) => inRange(a.date, range));
    const rangeInvoices = invoices.filter((i) => inRange(i.issueDate, range));
    const rangePayments = invoices.flatMap((i) => i.payments.map((p) => ({ ...p, invoice: i }))).filter((p) => inRange(p.date, range));

    const departmentPerformance = dir.departments.map((d) => {
      const appts = rangeAppts.filter((a) => a.departmentId === d.id);
      const deptInvoices = rangeInvoices.filter((i) => dir.patient(i.patientId)?.departmentId === d.id);
      return {
        Department: d.name,
        Patients: rangePatients.filter((p) => p.departmentId === d.id).length,
        Appointments: appts.length,
        Completed: appts.filter((a) => a.status === "Completed").length,
        CompletionRate: `${percent(appts.filter((a) => a.status === "Completed").length, appts.length)}%`,
        Revenue: Math.round(deptInvoices.reduce((s, i) => s + invoicePaid(i), 0)),
      };
    });

    const doctorPerformance = dir.doctors.map((d) => {
      const appts = rangeAppts.filter((a) => a.doctorId === d.id);
      const done = appts.filter((a) => a.status === "Completed").length;
      return {
        Doctor: d.fullName,
        Department: dir.departmentName(d.departmentId),
        Appointments: appts.length,
        Completed: done,
        NoShows: appts.filter((a) => a.status === "No Show").length,
        CompletionRate: percent(done, appts.length),
        Revenue: Math.round(rangeInvoices.filter((i) => i.doctorId === d.id).reduce((s, i) => s + invoicePaid(i), 0)),
      };
    });

    const bedsByDepartment = dir.departments
      .map((d) => {
        const list = beds.filter((b) => b.departmentId === d.id);
        return { Department: d.name, Total: list.length, Occupied: list.filter((b) => b.status === "Occupied").length, Available: list.filter((b) => b.status === "Available").length, Reserved: list.filter((b) => b.status === "Reserved").length, Maintenance: list.filter((b) => b.status === "Maintenance").length };
      })
      .filter((d) => d.Total > 0)
      .map((d) => ({ ...d, OccupancyRate: percent(d.Occupied, d.Total - d.Maintenance) }));

    const ageGroups = [
      { name: "0–17", test: (a: number) => a < 18 },
      { name: "18–34", test: (a: number) => a >= 18 && a < 35 },
      { name: "35–54", test: (a: number) => a >= 35 && a < 55 },
      { name: "55–74", test: (a: number) => a >= 55 && a < 75 },
      { name: "75+", test: (a: number) => a >= 75 },
    ].map((g) => ({ name: g.name, value: patients.filter((p) => g.test(calcAge(p.dob))).length }));

    return {
      rangePatients,
      rangeAppts,
      rangeInvoices,
      rangePayments,
      departmentPerformance,
      doctorPerformance: doctorPerformance.sort((a, b) => b.Appointments - a.Appointments),
      bedsByDepartment,
      ageGroups,
      collected: rangePayments.reduce((s, p) => s + p.amount, 0),
      billed: rangeInvoices.reduce((s, i) => s + invoiceTotal(i), 0),
      outstanding: rangeInvoices.reduce((s, i) => s + invoiceBalance(i), 0),
    };
  }, [patients, appointments, beds, invoices, range, dir]);

  const admissions = useMemo(() => admissionsSeries(patients, range), [patients, range]);
  const apptSeries = useMemo(() => appointmentsSeries(appointments, range), [appointments, range]);
  const revenue = useMemo(() => revenueSeries(invoices, range), [invoices, range]);
  const methodData = useMemo(() => {
    const map = new Map<string, number>();
    data.rangePayments.forEach((p) => map.set(p.method, (map.get(p.method) ?? 0) + p.amount));
    return Array.from(map.entries()).map(([name, value]) => ({ name, value: Math.round(value) }));
  }, [data.rangePayments]);

  const finished = data.rangeAppts.filter((a) => ["Completed", "Cancelled", "No Show"].includes(a.status));
  const occupied = beds.filter((b) => b.status === "Occupied").length;

  const exporter = (name: string, rows: Record<string, unknown>[]) => () => {
    if (exportCsv(`${name}-${range}`, rows)) toast.success(`${name.replace(/-/g, " ")} report exported`);
    else toast.error("No data to export for this range");
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & Analytics" description={`Operational insights — ${rangeLabel.toLowerCase()}.`} />

      <div className="max-w-full overflow-x-auto">
        <Tabs value={range} onChange={setRange} tabs={RANGE_OPTIONS.map((r) => ({ id: r.id, label: r.label }))} />
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <StatCard label="New admissions" value={data.rangePatients.length} icon={<Users className="size-5" />} />
        <StatCard label="Appointments" value={data.rangeAppts.length} icon={<CalendarCheck className="size-5" />} tone="accent" hint={`${percent(finished.filter((a) => a.status === "Completed").length, finished.length)}% completion`} />
        <StatCard label="Revenue collected" value={formatCurrency(data.collected, true)} icon={<CircleDollarSign className="size-5" />} tone="success" />
        <StatCard label="Billed in period" value={formatCurrency(data.billed, true)} icon={<Activity className="size-5" />} tone="secondary" hint={`${formatCurrency(data.outstanding, true)} outstanding`} />
        <StatCard label="Bed occupancy" value={`${percent(occupied, beds.filter((b) => b.status !== "Maintenance").length)}%`} icon={<BedDouble className="size-5" />} tone="warning" hint={`${occupied} of ${beds.length} beds`} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Section className="xl:col-span-2" title="Admission trends" description="Patients admitted vs. discharged" onExport={exporter("admission-trends", admissions)}>
          <TrendAreaChart data={admissions} series={[{ key: "Admissions", color: "#6366F1" }, { key: "Discharges", color: "#22D3EE" }]} />
        </Section>
        <Section title="Patient statistics" description="Status of all patients" onExport={exporter("patient-statistics", countBy(patients, (p) => p.status).map((r) => ({ Status: r.name, Patients: r.value })))}>
          <DonutChart data={countBy(patients, (p) => p.status)} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Patients by age group" description="All registered patients" onExport={exporter("age-groups", data.ageGroups.map((r) => ({ AgeGroup: r.name, Patients: r.value })))}>
          <HorizontalBarChart data={data.ageGroups} color="#8B5CF6" height={240} />
        </Section>
        <Section title="Patients by gender" description="All registered patients">
          <DonutChart data={countBy(patients, (p) => p.gender)} />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Appointment report" description="Outcomes over time" onExport={exporter("appointments", apptSeries)}>
          <GroupedBarChart stacked data={apptSeries} series={[{ key: "Completed", color: "#10B981" }, { key: "Upcoming", color: "#6366F1" }, { key: "Cancelled", color: "#EF4444" }, { key: "No Show", color: "#F59E0B" }]} />
        </Section>
        <Section title="Appointments by type" description="Within selected period" onExport={exporter("appointments-by-type", countBy(data.rangeAppts, (a) => a.type).map((r) => ({ Type: r.name, Appointments: r.value })))}>
          <HorizontalBarChart data={countBy(data.rangeAppts, (a) => a.type).sort((a, b) => b.value - a.value)} color="#22D3EE" />
        </Section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Section className="lg:col-span-2" title="Revenue report" description="Billed vs. collected" onExport={exporter("revenue", revenue)}>
          <GroupedBarChart currency data={revenue} series={[{ key: "Billed", color: "#8B5CF6" }, { key: "Collected", color: "#10B981" }]} />
        </Section>
        <Section title="Collections by method" description="Payments received (USD)">
          {methodData.length ? <DonutChart data={methodData} /> : <p className="py-16 text-center text-sm text-muted">No payments in this period.</p>}
        </Section>
      </div>

      <Section title="Bed occupancy report" description="Current capacity by department" onExport={exporter("bed-occupancy", data.bedsByDepartment)}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <GroupedBarChart height={260} data={data.bedsByDepartment.map((d) => ({ label: d.Department.replace("Intensive Care Unit", "ICU").replace("Internal Medicine", "Int. Med."), Occupied: d.Occupied, Available: d.Available, Reserved: d.Reserved, Maintenance: d.Maintenance }))} stacked series={[{ key: "Occupied", color: "#6366F1" }, { key: "Available", color: "#10B981" }, { key: "Reserved", color: "#F59E0B" }, { key: "Maintenance", color: "#94A3B8" }]} />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-muted">
                <tr>
                  <th className="py-2 pr-3 font-medium">Department</th>
                  <th className="py-2 pr-3 text-right font-medium">Beds</th>
                  <th className="py-2 pr-3 text-right font-medium">Occupied</th>
                  <th className="py-2 text-right font-medium">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.bedsByDepartment.map((d) => (
                  <tr key={d.Department}>
                    <td className="py-2 pr-3 text-fg">{d.Department}</td>
                    <td className="py-2 pr-3 text-right text-muted">{d.Total}</td>
                    <td className="py-2 pr-3 text-right text-muted">{d.Occupied}</td>
                    <td className="py-2 text-right font-medium text-fg">{d.OccupancyRate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <Section title="Department performance" description={`Activity in ${rangeLabel.toLowerCase()}`} onExport={exporter("department-performance", data.departmentPerformance)}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="text-xs uppercase text-muted">
              <tr>
                {["Department", "Patients", "Appointments", "Completed", "Completion", "Revenue"].map((h, i) => (
                  <th key={h} className={`py-2 pr-3 font-medium ${i > 0 ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.departmentPerformance.map((d) => (
                <tr key={d.Department}>
                  <td className="py-2.5 pr-3 font-medium text-fg">{d.Department}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.Patients}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.Appointments}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.Completed}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.CompletionRate}</td>
                  <td className="py-2.5 text-right font-medium text-fg">{formatCurrency(d.Revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Doctor performance" description="Ranked by appointment volume" onExport={exporter("doctor-performance", data.doctorPerformance)}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="text-xs uppercase text-muted">
              <tr>
                {["Doctor", "Department", "Appointments", "Completed", "No-shows", "Completion", "Revenue"].map((h, i) => (
                  <th key={h} className={`py-2 pr-3 font-medium ${i > 1 ? "text-right" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.doctorPerformance.map((d) => (
                <tr key={d.Doctor}>
                  <td className="py-2.5 pr-3 font-medium text-fg">{d.Doctor}</td>
                  <td className="py-2.5 pr-3 text-muted">{d.Department}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.Appointments}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.Completed}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.NoShows}</td>
                  <td className="py-2.5 pr-3 text-right text-muted">{d.CompletionRate}%</td>
                  <td className="py-2.5 text-right font-medium text-fg">{formatCurrency(d.Revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
