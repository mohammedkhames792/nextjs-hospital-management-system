"use client";

import { format } from "date-fns";
import { useMemo } from "react";
import { invoiceBalance, invoicePaid, invoiceTotal } from "@/lib/billing";
import { percent, todayStr } from "@/lib/utils";
import { useAppointmentsStore, useBedsStore, useBillingStore, useDepartmentsStore, useDoctorsStore, usePatientsStore } from "@/stores";

/** Aggregated, always-fresh KPIs derived from the persisted stores. */
export function useHospitalStats() {
  const patients = usePatientsStore((s) => s.items);
  const doctors = useDoctorsStore((s) => s.items);
  const appointments = useAppointmentsStore((s) => s.items);
  const departments = useDepartmentsStore((s) => s.items);
  const beds = useBedsStore((s) => s.items);
  const invoices = useBillingStore((s) => s.items);

  return useMemo(() => {
    const today = todayStr();
    const month = format(new Date(), "yyyy-MM");
    const usableBeds = beds.filter((b) => b.status !== "Maintenance");
    const occupied = beds.filter((b) => b.status === "Occupied").length;
    const available = beds.filter((b) => b.status === "Available").length;
    const todayAppointments = appointments.filter((a) => a.date === today);
    const finished = appointments.filter((a) => ["Completed", "Cancelled", "No Show"].includes(a.status));
    const monthlyRevenue = invoices.flatMap((i) => i.payments).filter((p) => p.date.startsWith(month)).reduce((s, p) => s + p.amount, 0);
    const billed = invoices.reduce((s, i) => s + invoiceTotal(i), 0);
    const collected = invoices.reduce((s, i) => s + invoicePaid(i), 0);
    return {
      totalPatients: patients.length,
      inpatients: patients.filter((p) => ["Admitted", "Under Observation", "Critical"].includes(p.status)).length,
      totalDoctors: doctors.length,
      availableDoctors: doctors.filter((d) => d.status === "Available").length,
      todayAppointments: todayAppointments.length,
      todayPending: todayAppointments.filter((a) => a.status === "Scheduled" || a.status === "Confirmed").length,
      totalBeds: beds.length,
      availableBeds: available,
      occupiedBeds: occupied,
      activeDepartments: departments.filter((d) => d.status === "Active").length,
      totalDepartments: departments.length,
      monthlyRevenue,
      billed,
      collected,
      outstanding: invoices.reduce((s, i) => s + invoiceBalance(i), 0),
      occupancyRate: percent(occupied, usableBeds.length),
      completionRate: percent(finished.filter((a) => a.status === "Completed").length, finished.length),
      noShowRate: percent(finished.filter((a) => a.status === "No Show").length, finished.length),
      collectionRate: percent(Math.round(collected), Math.round(billed)),
      doctorAvailability: percent(doctors.filter((d) => d.status === "Available").length, doctors.length),
    };
  }, [patients, doctors, appointments, departments, beds, invoices]);
}
