import { invoiceBalance } from "@/lib/billing";
import { nextId, todayStr, uid } from "@/lib/utils";
import { logActivity } from "@/stores/activity-store";
import {
  useAppointmentsStore,
  useBedsStore,
  useBillingStore,
  useDepartmentsStore,
  useDoctorsStore,
  usePatientsStore,
  useRecordsStore,
  useStaffStore,
} from "@/stores/entity-stores";
import type {
  Appointment,
  Bed,
  Department,
  Doctor,
  Invoice,
  MedicalRecord,
  Patient,
  Payment,
  StaffMember,
} from "@/types";
import { INPATIENT_STATUSES } from "@/constants/domain";

const now = () => new Date().toISOString();
const patients = () => usePatientsStore.getState();
const doctors = () => useDoctorsStore.getState();
const appointments = () => useAppointmentsStore.getState();
const departments = () => useDepartmentsStore.getState();
const beds = () => useBedsStore.getState();
const records = () => useRecordsStore.getState();
const staff = () => useStaffStore.getState();
const billing = () => useBillingStore.getState();

const patientName = (id: string) => patients().items.find((p) => p.id === id)?.fullName ?? "Unknown patient";

/* ======================= Patients ======================= */
export type PatientInput = Omit<Patient, "id" | "createdAt">;

export function createPatient(input: PatientInput): Patient {
  const patient: Patient = {
    ...input,
    id: nextId("PT", patients().items.map((p) => p.id)),
    dischargedAt: input.status === "Discharged" ? input.admissionDate : null,
    createdAt: now(),
  };
  patients().add(patient);
  logActivity(`New patient registered: ${patient.fullName}`, "patient");
  return patient;
}

export function updatePatient(id: string, input: PatientInput): void {
  const previous = patients().items.find((p) => p.id === id);
  const dischargedAt = input.status !== "Discharged" ? null : previous?.status === "Discharged" ? (previous.dischargedAt ?? todayStr()) : todayStr();
  patients().update(id, { ...input, dischargedAt });
  if (!(INPATIENT_STATUSES as readonly string[]).includes(input.status)) releaseBedForPatient(id);
  logActivity(`Patient record updated: ${input.fullName}`, "patient");
}

export function deletePatient(id: string): void {
  const name = patientName(id);
  releaseBedForPatient(id, false);
  appointments().removeWhere((a) => a.patientId === id);
  records().removeWhere((r) => r.patientId === id);
  billing().removeWhere((i) => i.patientId === id);
  patients().remove(id);
  logActivity(`Patient deleted: ${name}`, "patient");
}

/* ======================= Doctors ======================= */
export type DoctorInput = Omit<Doctor, "id" | "createdAt">;

export function createDoctor(input: DoctorInput): Doctor {
  const doctor: Doctor = { ...input, id: nextId("DOC", doctors().items.map((d) => d.id)), createdAt: now() };
  doctors().add(doctor);
  staff().add({
    id: nextId("STF", staff().items.map((s) => s.id)),
    doctorId: doctor.id,
    fullName: doctor.fullName,
    role: "Doctor",
    jobTitle: doctor.specialization,
    departmentId: doctor.departmentId,
    phone: doctor.phone,
    email: doctor.email,
    status: doctor.status === "On Leave" ? "On Leave" : "Active",
    shift: "Rotating",
    hireDate: todayStr(),
    createdAt: now(),
  });
  logActivity(`${doctor.fullName} joined the medical team`, "doctor");
  return doctor;
}

/** Keeps the linked staff record's employment status in step with the doctor's availability. */
function syncStaffStatus(doctorId: string, doctorStatus: Doctor["status"]): void {
  if (doctorStatus === "On Leave") staff().patchWhere((s) => s.doctorId === doctorId, { status: "On Leave" });
  else staff().patchWhere((s) => s.doctorId === doctorId && s.status === "On Leave", { status: "Active" });
}

export function updateDoctor(id: string, input: DoctorInput): void {
  doctors().update(id, input);
  staff().patchWhere((s) => s.doctorId === id, {
    fullName: input.fullName,
    jobTitle: input.specialization,
    departmentId: input.departmentId,
    phone: input.phone,
    email: input.email,
  });
  syncStaffStatus(id, input.status);
  logActivity(`Doctor profile updated: ${input.fullName}`, "doctor");
}

export function deleteDoctor(id: string): void {
  const doctor = doctors().items.find((d) => d.id === id);
  const today = todayStr();
  appointments().patchWhere(
    (a) => a.doctorId === id && a.date >= today && (a.status === "Scheduled" || a.status === "Confirmed"),
    { status: "Cancelled" },
  );
  patients().patchWhere((p) => p.doctorId === id, { doctorId: "" });
  departments().patchWhere((d) => d.headDoctorId === id, { headDoctorId: "" });
  staff().removeWhere((s) => s.doctorId === id);
  doctors().remove(id);
  logActivity(`Doctor removed: ${doctor?.fullName ?? id}`, "doctor");
}

/* ======================= Appointments ======================= */
export type AppointmentInput = Omit<Appointment, "id" | "createdAt">;

/** Statuses that occupy a time slot (cancelled / no-show appointments free it). */
export const ACTIVE_STATUSES: Appointment["status"][] = ["Scheduled", "Confirmed", "Completed"];

export function findAppointmentConflict(
  input: Pick<Appointment, "doctorId" | "patientId" | "date" | "time">,
  excludeId?: string,
  list: Appointment[] = appointments().items,
): { kind: "doctor" | "patient"; appointment: Appointment } | null {
  for (const a of list) {
    if (a.id === excludeId || !ACTIVE_STATUSES.includes(a.status)) continue;
    if (a.date !== input.date || a.time !== input.time) continue;
    if (a.doctorId === input.doctorId) return { kind: "doctor", appointment: a };
    if (a.patientId === input.patientId) return { kind: "patient", appointment: a };
  }
  return null;
}

function assertNoConflict(input: AppointmentInput, excludeId?: string): void {
  if (!ACTIVE_STATUSES.includes(input.status)) return;
  const conflict = findAppointmentConflict(input, excludeId);
  if (conflict) {
    throw new Error(
      conflict.kind === "doctor"
        ? `This doctor already has appointment ${conflict.appointment.id} at that time.`
        : `This patient already has appointment ${conflict.appointment.id} at that time.`,
    );
  }
}

export function createAppointment(input: AppointmentInput): Appointment {
  assertNoConflict(input);
  const appointment: Appointment = { ...input, id: nextId("APT", appointments().items.map((a) => a.id)), createdAt: now() };
  appointments().add(appointment);
  logActivity(`Appointment ${appointment.id} scheduled for ${patientName(input.patientId)}`, "appointment");
  return appointment;
}

export function updateAppointment(id: string, input: AppointmentInput): void {
  assertNoConflict(input, id);
  appointments().update(id, input);
  logActivity(`Appointment ${id} updated`, "appointment");
}

export function setAppointmentStatus(id: string, status: Appointment["status"]): void {
  const current = appointments().items.find((a) => a.id === id);
  if (!current) return;
  if (ACTIVE_STATUSES.includes(status)) assertNoConflict({ ...current, status }, id);
  appointments().update(id, { status });
  logActivity(`Appointment ${id} marked as ${status.toLowerCase()}`, "appointment");
}

export function deleteAppointment(id: string): void {
  appointments().remove(id);
  logActivity(`Appointment ${id} deleted`, "appointment");
}

/* ======================= Departments ======================= */
export type DepartmentInput = Omit<Department, "id" | "createdAt">;

function assertUniqueDepartment(input: DepartmentInput, excludeId?: string): void {
  const others = departments().items.filter((d) => d.id !== excludeId);
  if (others.some((d) => d.name.toLowerCase() === input.name.trim().toLowerCase())) throw new Error("A department with this name already exists.");
  if (others.some((d) => d.code.toLowerCase() === input.code.trim().toLowerCase())) throw new Error(`The code ${input.code.toUpperCase()} is already used by another department.`);
}

export function createDepartment(input: DepartmentInput): Department {
  assertUniqueDepartment(input);
  const department: Department = { ...input, id: nextId("DEP", departments().items.map((d) => d.id)), createdAt: now() };
  departments().add(department);
  logActivity(`Department created: ${department.name}`, "department");
  return department;
}

export function updateDepartment(id: string, input: DepartmentInput): void {
  assertUniqueDepartment(input, id);
  departments().update(id, input);
  logActivity(`Department updated: ${input.name}`, "department");
}

export function deleteDepartment(id: string): void {
  const dept = departments().items.find((d) => d.id === id);
  const docCount = doctors().items.filter((d) => d.departmentId === id).length;
  const patientCount = patients().items.filter((p) => p.departmentId === id).length;
  const bedCount = beds().items.filter((b) => b.departmentId === id).length;
  const staffCount = staff().items.filter((s) => s.departmentId === id && !s.doctorId).length;
  if (docCount + patientCount + bedCount + staffCount > 0) {
    throw new Error(
      `Cannot delete ${dept?.name ?? "department"}: it still has ${docCount} doctor(s), ${patientCount} patient(s), ${bedCount} bed(s) and ${staffCount} other staff member(s). Reassign them first.`,
    );
  }
  departments().remove(id);
  logActivity(`Department deleted: ${dept?.name ?? id}`, "department");
}

/* ======================= Beds ======================= */
export type BedInput = Omit<Bed, "id" | "patientId" | "assignedAt">;

function assertUniqueBedLabel(input: Pick<Bed, "roomNumber" | "label">, excludeId?: string): void {
  const clash = beds().items.some(
    (b) => b.id !== excludeId && b.roomNumber === input.roomNumber.trim() && b.label.toLowerCase() === input.label.trim().toLowerCase(),
  );
  if (clash) throw new Error(`Room ${input.roomNumber} already has a bed labelled “${input.label.trim()}”.`);
}

export function createBed(input: BedInput): Bed {
  assertUniqueBedLabel(input);
  const bed: Bed = { ...input, id: nextId("BED", beds().items.map((b) => b.id)), patientId: null, assignedAt: null };
  if (bed.status === "Occupied") bed.status = "Available";
  beds().add(bed);
  logActivity(`Bed added: Room ${bed.roomNumber} ${bed.label}`, "bed");
  return bed;
}

export function createRoom(input: { roomNumber: string; departmentId: string; type: Bed["type"]; bedCount: number; dailyRate: number; floor: number }): number {
  const exists = beds().items.some((b) => b.roomNumber === input.roomNumber);
  if (exists) throw new Error(`Room ${input.roomNumber} already exists.`);
  const ids = beds().items.map((b) => b.id);
  for (let i = 0; i < input.bedCount; i++) {
    const id = nextId("BED", ids);
    ids.push(id);
    beds().add({
      id,
      roomNumber: input.roomNumber,
      label: `Bed ${String.fromCharCode(65 + i)}`,
      departmentId: input.departmentId,
      type: input.type,
      status: "Available",
      patientId: null,
      dailyRate: input.dailyRate,
      floor: input.floor,
      assignedAt: null,
    });
  }
  logActivity(`Room ${input.roomNumber} created with ${input.bedCount} bed(s)`, "bed");
  return input.bedCount;
}

export function updateBed(id: string, input: BedInput): void {
  const bed = beds().items.find((b) => b.id === id);
  if (!bed) return;
  assertUniqueBedLabel(input, id);
  if (bed.status === "Occupied" && input.status !== "Occupied") {
    throw new Error("Discharge the patient before changing the status of an occupied bed.");
  }
  const status = bed.patientId ? "Occupied" : input.status === "Occupied" ? "Available" : input.status;
  beds().update(id, { ...input, status });
  logActivity(`Bed updated: Room ${input.roomNumber} ${input.label}`, "bed");
}

export function deleteBed(id: string): void {
  const bed = beds().items.find((b) => b.id === id);
  if (bed?.status === "Occupied") throw new Error("Cannot remove an occupied bed. Discharge the patient first.");
  beds().remove(id);
  logActivity(`Bed removed: Room ${bed?.roomNumber} ${bed?.label}`, "bed");
}

function releaseBedForPatient(patientId: string, log = true): void {
  const bed = beds().items.find((b) => b.patientId === patientId);
  if (!bed) return;
  beds().update(bed.id, { patientId: null, status: "Available", assignedAt: null });
  if (log) logActivity(`Bed ${bed.roomNumber}-${bed.label} released`, "bed");
}

export function assignPatientToBed(bedId: string, patientId: string): void {
  const bed = beds().items.find((b) => b.id === bedId);
  const patient = patients().items.find((p) => p.id === patientId);
  if (!bed || !patient) throw new Error("Bed or patient not found.");
  if (bed.status === "Occupied" || bed.status === "Maintenance") throw new Error("This bed is not available for assignment.");
  releaseBedForPatient(patientId, false);
  beds().update(bedId, { patientId, status: "Occupied", assignedAt: now() });
  if (!(INPATIENT_STATUSES as readonly string[]).includes(patient.status)) {
    patients().update(patientId, { status: "Admitted", admissionDate: todayStr(), dischargedAt: null });
  }
  logActivity(`${patient.fullName} assigned to Room ${bed.roomNumber} ${bed.label}`, "bed");
}

export function dischargeBed(bedId: string): void {
  const bed = beds().items.find((b) => b.id === bedId);
  if (!bed?.patientId) throw new Error("This bed has no patient to discharge.");
  const name = patientName(bed.patientId);
  patients().update(bed.patientId, { status: "Discharged", dischargedAt: todayStr() });
  beds().update(bedId, { patientId: null, status: "Available", assignedAt: null });
  logActivity(`${name} discharged from Room ${bed.roomNumber} ${bed.label}`, "bed");
}

/* ======================= Medical records ======================= */
export type RecordInput = Omit<MedicalRecord, "id" | "createdAt">;

export function createRecord(input: RecordInput): MedicalRecord {
  const record: MedicalRecord = { ...input, id: nextId("MR", records().items.map((r) => r.id)), createdAt: now() };
  records().add(record);
  logActivity(`${record.type} record added for ${patientName(record.patientId)}`, "record");
  return record;
}

export function updateRecord(id: string, input: RecordInput): void {
  records().update(id, input);
  logActivity(`Medical record ${id} updated`, "record");
}

export function deleteRecord(id: string): void {
  records().remove(id);
  logActivity(`Medical record ${id} deleted`, "record");
}

/* ======================= Staff ======================= */
export type StaffInput = Omit<StaffMember, "id" | "createdAt" | "doctorId">;

export function createStaff(input: StaffInput): StaffMember {
  const member: StaffMember = { ...input, id: nextId("STF", staff().items.map((s) => s.id)), doctorId: null, createdAt: now() };
  staff().add(member);
  logActivity(`Staff member added: ${member.fullName} (${member.role})`, "staff");
  return member;
}

export function updateStaff(id: string, input: StaffInput): void {
  const current = staff().items.find((s) => s.id === id);
  const linked = current?.doctorId;
  // A doctor's staff record always stays a "Doctor"; role changes belong to the Doctors module.
  staff().update(id, linked ? { ...input, role: "Doctor" } : input);
  if (linked) {
    const doctor = doctors().items.find((d) => d.id === linked);
    const status: Doctor["status"] | undefined =
      input.status === "On Leave" ? "On Leave" : doctor?.status === "On Leave" && current?.status === "On Leave" ? "Available" : undefined;
    doctors().update(linked, {
      fullName: input.fullName,
      specialization: input.jobTitle,
      phone: input.phone,
      email: input.email,
      departmentId: input.departmentId,
      ...(status ? { status } : {}),
    });
  }
  logActivity(`Staff record updated: ${input.fullName}`, "staff");
}

export function deleteStaff(id: string): void {
  const member = staff().items.find((s) => s.id === id);
  if (member?.doctorId) throw new Error("This staff member is linked to a doctor profile. Remove the doctor from the Doctors module instead.");
  staff().remove(id);
  logActivity(`Staff member removed: ${member?.fullName ?? id}`, "staff");
}

/* ======================= Billing ======================= */
export type InvoiceInput = Omit<Invoice, "id" | "createdAt" | "payments">;

export function createInvoice(input: InvoiceInput): Invoice {
  const invoice: Invoice = { ...input, id: nextId("INV", billing().items.map((i) => i.id)), payments: [], createdAt: now() };
  billing().add(invoice);
  logActivity(`Invoice ${invoice.id} created for ${patientName(invoice.patientId)}`, "billing");
  return invoice;
}

export function updateInvoice(id: string, input: InvoiceInput): void {
  billing().update(id, input);
  logActivity(`Invoice ${id} updated`, "billing");
}

export function deleteInvoice(id: string): void {
  billing().remove(id);
  logActivity(`Invoice ${id} deleted`, "billing");
}

export function recordPayment(invoiceId: string, payment: Omit<Payment, "id">): void {
  const invoice = billing().items.find((i) => i.id === invoiceId);
  if (!invoice) throw new Error("Invoice not found.");
  const balance = invoiceBalance(invoice);
  if (payment.amount > balance + 0.001) throw new Error(`Payment exceeds the outstanding balance of $${balance.toFixed(2)}.`);
  billing().update(invoiceId, { payments: [...invoice.payments, { ...payment, id: uid("PAY") }] });
  logActivity(`Payment of $${payment.amount.toFixed(2)} received for invoice ${invoiceId}`, "billing");
}

export function deletePayment(invoiceId: string, paymentId: string): void {
  const invoice = billing().items.find((i) => i.id === invoiceId);
  if (!invoice) return;
  billing().update(invoiceId, { payments: invoice.payments.filter((p) => p.id !== paymentId) });
  logActivity(`Payment removed from invoice ${invoiceId}`, "billing");
}

export function setDoctorStatus(id: string, status: Doctor["status"]): void {
  const doctor = doctors().items.find((d) => d.id === id);
  if (!doctor) return;
  doctors().update(id, { status });
  syncStaffStatus(id, status);
  logActivity(`${doctor.fullName} is now ${status.toLowerCase()}`, "doctor");
}
