import { getSeed } from "@/lib/mock-data";
import type { Appointment, Bed, Department, Doctor, Invoice, MedicalRecord, Patient, StaffMember } from "@/types";
import { createEntityStore } from "./create-entity-store";

export const usePatientsStore = createEntityStore<Patient>("hms.patients", () => getSeed().patients);
export const useDoctorsStore = createEntityStore<Doctor>("hms.doctors", () => getSeed().doctors);
export const useAppointmentsStore = createEntityStore<Appointment>("hms.appointments", () => getSeed().appointments);
export const useDepartmentsStore = createEntityStore<Department>("hms.departments", () => getSeed().departments);
export const useBedsStore = createEntityStore<Bed>("hms.beds", () => getSeed().beds);
export const useRecordsStore = createEntityStore<MedicalRecord>("hms.records", () => getSeed().records);
export const useStaffStore = createEntityStore<StaffMember>("hms.staff", () => getSeed().staff);
export const useBillingStore = createEntityStore<Invoice>("hms.invoices", () => getSeed().invoices);
