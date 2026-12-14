import { z } from "zod";
import {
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
  RECORD_TYPES,
  SHIFTS,
  STAFF_ROLES,
} from "@/constants/domain";
import { todayStr } from "@/lib/utils";

const required = (label: string) => z.string().trim().min(1, `${label} is required`);
const phoneField = z
  .string()
  .trim()
  .min(1, "Phone number is required")
  .regex(/^[+()\-.\s\d]{7,22}$/, "Enter a valid phone number");
const emailField = z.string().trim().min(1, "Email is required").email("Enter a valid email address");
const dateField = (label: string) => z.string().min(1, `${label} is required`);
const num = (label: string) => z.number({ error: `${label} must be a number` });

export const passwordField = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Include at least one uppercase letter")
  .regex(/[0-9]/, "Include at least one number");

/* ---------- auth ---------- */
export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Password is required"),
  remember: z.boolean(),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
    email: emailField,
    role: required("Role"),
    password: passwordField,
    confirmPassword: z.string().min(1, "Please confirm your password"),
    terms: z.boolean().refine((v) => v, "You must accept the terms to continue"),
  })
  .refine((v) => v.password === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
export type RegisterValues = z.infer<typeof registerSchema>;

export const forgotSchema = z.object({ email: emailField });
export type ForgotValues = z.infer<typeof forgotSchema>;

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: emailField,
  phone: z.string().trim().regex(/^$|^[+()\-.\s\d]{7,22}$/, "Enter a valid phone number"),
  role: required("Role"),
  title: required("Title"),
});
export type ProfileValues = z.infer<typeof profileSchema>;

export const passwordChangeSchema = z
  .object({
    current: z.string().min(1, "Current password is required"),
    next: passwordField,
    confirm: z.string().min(1, "Confirm your new password"),
  })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
export type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;

/* ---------- patients ---------- */
export const medicationSchema = z.object({
  name: required("Medication name"),
  dosage: required("Dosage"),
  frequency: required("Frequency"),
});

export const patientSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  dob: dateField("Date of birth").refine((v) => v <= todayStr(), "Date of birth cannot be in the future"),
  gender: z.enum(GENDERS),
  phone: phoneField,
  email: emailField,
  address: z.string().trim().min(5, "Address must be at least 5 characters"),
  bloodGroup: z.enum(BLOOD_GROUPS),
  emergencyContactName: z.string().trim().min(2, "Emergency contact name is required"),
  emergencyContactPhone: phoneField,
  doctorId: required("Assigned doctor"),
  departmentId: required("Department"),
  admissionDate: dateField("Admission date"),
  status: z.enum(PATIENT_STATUSES),
  medicalHistory: z.string(),
  allergies: z.string(),
  medications: z.array(medicationSchema),
});
export type PatientFormValues = z.infer<typeof patientSchema>;

/* ---------- doctors ---------- */
export const doctorSchema = z.object({
  fullName: z
    .string()
    .trim()
    .refine((v) => v.replace(/^Dr\.?\s*/i, "").trim().length >= 2, "Enter the doctor's full name"),
  specialization: required("Specialization"),
  departmentId: required("Department"),
  experience: num("Experience").min(0, "Cannot be negative").max(60, "Maximum 60 years"),
  phone: phoneField,
  email: emailField,
  status: z.enum(DOCTOR_STATUSES),
  consultationFee: num("Fee").min(0, "Cannot be negative"),
  qualifications: required("Qualifications"),
  bio: z.string().trim().max(400, "Keep the bio under 400 characters"),
});
export type DoctorFormValues = z.infer<typeof doctorSchema>;

/* ---------- appointments ---------- */
export const appointmentSchema = z.object({
  patientId: required("Patient"),
  doctorId: required("Doctor"),
  departmentId: required("Department"),
  date: dateField("Appointment date"),
  time: required("Appointment time"),
  type: z.enum(APPOINTMENT_TYPES),
  reason: z.string().trim().min(3, "Please describe the reason for the visit"),
  status: z.enum(APPOINTMENT_STATUSES),
});
export type AppointmentFormValues = z.infer<typeof appointmentSchema>;

/* ---------- departments ---------- */
export const departmentSchema = z.object({
  name: z.string().trim().min(2, "Department name is required"),
  code: z.string().trim().min(2, "Code is required").max(5, "Max 5 characters"),
  description: z.string().trim().min(10, "Add a short description (10+ characters)"),
  headDoctorId: z.string(),
  floor: num("Floor").int("Floor must be a whole number").min(0).max(40),
  phone: phoneField,
  status: z.enum(DEPARTMENT_STATUSES),
});
export type DepartmentFormValues = z.infer<typeof departmentSchema>;

/* ---------- beds ---------- */
export const bedSchema = z.object({
  roomNumber: required("Room number"),
  label: required("Bed label"),
  departmentId: required("Department"),
  type: z.enum(BED_TYPES),
  status: z.enum(BED_STATUSES),
  dailyRate: num("Daily rate").min(0, "Cannot be negative"),
  floor: num("Floor").int("Floor must be a whole number").min(0).max(40),
});
export type BedFormValues = z.infer<typeof bedSchema>;

export const roomSchema = z.object({
  roomNumber: required("Room number"),
  departmentId: required("Department"),
  type: z.enum(BED_TYPES),
  bedCount: num("Bed count").int().min(1, "At least 1 bed").max(8, "Maximum 8 beds"),
  dailyRate: num("Daily rate").min(0, "Cannot be negative"),
  floor: num("Floor").int().min(0).max(40),
});
export type RoomFormValues = z.infer<typeof roomSchema>;

export const assignBedSchema = z.object({ patientId: required("Patient") });
export type AssignBedValues = z.infer<typeof assignBedSchema>;

/* ---------- medical records ---------- */
export const labResultSchema = z.object({
  test: z.string(),
  value: z.string(),
  unit: z.string(),
  range: z.string(),
  flag: z.enum(LAB_FLAGS),
});

export const recordSchema = z
  .object({
    patientId: required("Patient"),
    doctorId: required("Doctor"),
    date: dateField("Date"),
    type: z.enum(RECORD_TYPES),
    title: z.string().trim().min(3, "Title is required"),
    description: z.string().trim().min(5, "Add a short description"),
    labResults: z.array(labResultSchema),
    medName: z.string(),
    medDosage: z.string(),
    medFrequency: z.string(),
    medDuration: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "Lab Result") {
      if (v.labResults.length === 0) ctx.addIssue({ code: "custom", path: ["labResults"], message: "Add at least one lab result" });
      v.labResults.forEach((row, i) => {
        if (!row.test.trim()) ctx.addIssue({ code: "custom", path: ["labResults", i, "test"], message: "Test name is required" });
        if (!row.value.trim()) ctx.addIssue({ code: "custom", path: ["labResults", i, "value"], message: "Value is required" });
      });
    }
    if (v.type === "Medication") {
      (["medName", "medDosage", "medFrequency", "medDuration"] as const).forEach((key) => {
        if (!v[key].trim()) ctx.addIssue({ code: "custom", path: [key], message: "Required for medication records" });
      });
    }
  });
export type RecordFormValues = z.infer<typeof recordSchema>;

/* ---------- staff ---------- */
export const staffSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required"),
  role: z.enum(STAFF_ROLES),
  jobTitle: required("Job title"),
  departmentId: required("Department"),
  phone: phoneField,
  email: emailField,
  status: z.enum(EMPLOYMENT_STATUSES),
  shift: z.enum(SHIFTS),
  hireDate: dateField("Hire date"),
});
export type StaffFormValues = z.infer<typeof staffSchema>;

/* ---------- billing ---------- */
export const invoiceItemSchema = z.object({
  description: required("Description"),
  quantity: num("Quantity").int("Whole numbers only").min(1, "Min 1"),
  unitPrice: num("Price").min(0, "Cannot be negative"),
});

export const invoiceSchema = z
  .object({
    patientId: required("Patient"),
    doctorId: required("Doctor"),
    issueDate: dateField("Issue date"),
    dueDate: dateField("Due date"),
    items: z.array(invoiceItemSchema).min(1, "Add at least one line item"),
    discount: num("Discount").min(0, "Cannot be negative"),
    taxRate: num("Tax rate").min(0, "Cannot be negative").max(40, "Maximum 40%"),
    notes: z.string().max(300, "Keep notes under 300 characters"),
  })
  .refine((v) => v.dueDate >= v.issueDate, { path: ["dueDate"], message: "Due date must be on or after the issue date" })
  .refine((v) => v.discount <= v.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0), { path: ["discount"], message: "Discount cannot exceed the invoice subtotal" });
export type InvoiceFormValues = z.infer<typeof invoiceSchema>;

export const paymentSchema = z.object({
  amount: num("Amount").positive("Amount must be greater than zero"),
  date: dateField("Payment date"),
  method: z.enum(PAYMENT_METHODS),
});
export type PaymentFormValues = z.infer<typeof paymentSchema>;
