"use client";

import { useMemo } from "react";
import { useDepartmentsStore, useDoctorsStore, usePatientsStore } from "@/stores";
import type { Department, Doctor, Patient } from "@/types";

/** Fast id → entity lookups with safe fallbacks for deleted records. */
export function useDirectory() {
  const patients = usePatientsStore((s) => s.items);
  const doctors = useDoctorsStore((s) => s.items);
  const departments = useDepartmentsStore((s) => s.items);

  return useMemo(() => {
    const p = new Map<string, Patient>(patients.map((x) => [x.id, x]));
    const d = new Map<string, Doctor>(doctors.map((x) => [x.id, x]));
    const dep = new Map<string, Department>(departments.map((x) => [x.id, x]));
    return {
      patients,
      doctors,
      departments,
      patient: (id: string) => p.get(id),
      doctor: (id: string) => d.get(id),
      department: (id: string) => dep.get(id),
      patientName: (id: string) => p.get(id)?.fullName ?? "Deleted patient",
      doctorName: (id: string) => d.get(id)?.fullName ?? "Unassigned",
      departmentName: (id: string) => dep.get(id)?.name ?? "No department",
    };
  }, [patients, doctors, departments]);
}
