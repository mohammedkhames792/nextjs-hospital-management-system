export const GENDERS = ["Male", "Female", "Other"] as const;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const PATIENT_STATUSES = ["Admitted", "Outpatient", "Under Observation", "Critical", "Discharged"] as const;
export const DOCTOR_STATUSES = ["Available", "In Surgery", "On Leave", "Off Duty"] as const;
export const APPOINTMENT_STATUSES = ["Scheduled", "Confirmed", "Completed", "Cancelled", "No Show"] as const;
export const APPOINTMENT_TYPES = ["Consultation", "Follow-up", "Check-up", "Emergency", "Surgery Consult", "Lab Test", "Imaging"] as const;
export const DEPARTMENT_STATUSES = ["Active", "Inactive"] as const;
export const BED_STATUSES = ["Available", "Occupied", "Reserved", "Maintenance"] as const;
export const BED_TYPES = ["General", "Private", "ICU", "Emergency", "Pediatric"] as const;
export const RECORD_TYPES = ["Diagnosis", "Treatment", "Medication", "Lab Result", "Doctor Note"] as const;
export const LAB_FLAGS = ["Normal", "High", "Low"] as const;
export const STAFF_ROLES = ["Doctor", "Nurse", "Receptionist", "Technician", "Administrator", "Pharmacist"] as const;
export const EMPLOYMENT_STATUSES = ["Active", "On Leave", "Probation", "Resigned"] as const;
export const SHIFTS = ["Morning", "Evening", "Night", "Rotating"] as const;
export const PAYMENT_STATUSES = ["Paid", "Pending", "Partially Paid", "Overdue"] as const;
export const PAYMENT_METHODS = ["Card", "Cash", "Insurance", "Bank Transfer"] as const;

export const INPATIENT_STATUSES = ["Admitted", "Under Observation", "Critical"] as const;

export const TIME_SLOTS: string[] = Array.from({ length: 22 }, (_, i) => {
  const minutes = 8 * 60 + i * 30;
  const h = String(Math.floor(minutes / 60)).padStart(2, "0");
  const m = String(minutes % 60).padStart(2, "0");
  return `${h}:${m}`;
});

export const SERVICE_CATALOG: { description: string; price: number }[] = [
  { description: "General Consultation", price: 120 },
  { description: "Specialist Consultation", price: 220 },
  { description: "Room Charges (per day)", price: 340 },
  { description: "ICU Care (per day)", price: 1450 },
  { description: "Complete Blood Count", price: 45 },
  { description: "MRI Scan", price: 780 },
  { description: "CT Scan", price: 560 },
  { description: "X-Ray", price: 95 },
  { description: "ECG", price: 70 },
  { description: "Surgical Procedure", price: 4200 },
  { description: "Physiotherapy Session", price: 85 },
  { description: "Pharmacy Dispensing", price: 160 },
  { description: "Emergency Care", price: 650 },
];
