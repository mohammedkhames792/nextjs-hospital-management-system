import type {
  APPOINTMENT_STATUSES,
  APPOINTMENT_TYPES,
  BED_STATUSES,
  BED_TYPES,
  BLOOD_GROUPS,
  DEPARTMENT_STATUSES,
  DOCTOR_STATUSES,
  EMPLOYMENT_STATUSES,
  GENDERS,
  LAB_FLAGS,
  PATIENT_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  RECORD_TYPES,
  SHIFTS,
  STAFF_ROLES,
} from "@/constants/domain";

export type Gender = (typeof GENDERS)[number];
export type BloodGroup = (typeof BLOOD_GROUPS)[number];
export type PatientStatus = (typeof PATIENT_STATUSES)[number];
export type DoctorStatus = (typeof DOCTOR_STATUSES)[number];
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];
export type DepartmentStatus = (typeof DEPARTMENT_STATUSES)[number];
export type BedStatus = (typeof BED_STATUSES)[number];
export type BedType = (typeof BED_TYPES)[number];
export type RecordType = (typeof RECORD_TYPES)[number];
export type LabFlag = (typeof LAB_FLAGS)[number];
export type StaffRole = (typeof STAFF_ROLES)[number];
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];
export type Shift = (typeof SHIFTS)[number];
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
}

export interface Patient {
  id: string;
  fullName: string;
  dob: string;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  bloodGroup: BloodGroup;
  emergencyContactName: string;
  emergencyContactPhone: string;
  doctorId: string;
  departmentId: string;
  admissionDate: string;
  /** Set when the patient is discharged. Optional so data saved by earlier versions keeps working. */
  dischargedAt?: string | null;
  status: PatientStatus;
  medicalHistory: string[];
  allergies: string[];
  medications: Medication[];
  createdAt: string;
}

export interface Doctor {
  id: string;
  fullName: string;
  specialization: string;
  departmentId: string;
  experience: number;
  phone: string;
  email: string;
  status: DoctorStatus;
  consultationFee: number;
  qualifications: string;
  bio: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  date: string;
  time: string;
  type: AppointmentType;
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  headDoctorId: string;
  floor: number;
  phone: string;
  status: DepartmentStatus;
  createdAt: string;
}

export interface Bed {
  id: string;
  roomNumber: string;
  label: string;
  departmentId: string;
  type: BedType;
  status: BedStatus;
  patientId: string | null;
  dailyRate: number;
  floor: number;
  assignedAt: string | null;
}

export interface LabResult {
  test: string;
  value: string;
  unit: string;
  range: string;
  flag: LabFlag;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  type: RecordType;
  title: string;
  description: string;
  labResults: LabResult[];
  medication: Medication & { duration: string } | null;
  createdAt: string;
}

export interface StaffMember {
  id: string;
  doctorId: string | null;
  fullName: string;
  role: StaffRole;
  jobTitle: string;
  departmentId: string;
  phone: string;
  email: string;
  status: EmploymentStatus;
  shift: Shift;
  hireDate: string;
  createdAt: string;
}

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: PaymentMethod;
}

export interface Invoice {
  id: string;
  patientId: string;
  doctorId: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  discount: number;
  taxRate: number;
  notes: string;
  payments: Payment[];
  createdAt: string;
}

export interface Activity {
  id: string;
  message: string;
  kind: "patient" | "doctor" | "appointment" | "department" | "bed" | "record" | "staff" | "billing" | "auth";
  timestamp: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  title: string;
  avatar: string | null;
  createdAt: string;
}

export interface Account extends UserProfile {
  password: string;
}
