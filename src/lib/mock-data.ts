import { addDays, format, parseISO, subDays, subYears } from "date-fns";
import { INPATIENT_STATUSES, SERVICE_CATALOG, TIME_SLOTS } from "@/constants/domain";
import type {
  Account,
  Activity,
  Appointment,
  AppointmentStatus,
  AppointmentType,
  Bed,
  BedType,
  BloodGroup,
  Department,
  Doctor,
  Gender,
  Invoice,
  InvoiceItem,
  LabResult,
  MedicalRecord,
  Medication,
  Patient,
  PatientStatus,
  Payment,
  PaymentMethod,
  RecordType,
  Shift,
  StaffMember,
  StaffRole,
} from "@/types";

/* ---------- deterministic helpers ---------- */
function createRng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = createRng(20240611);
const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
const pick = <T,>(list: readonly T[]): T => list[Math.floor(rand() * list.length)];
const chance = (p: number) => rand() < p;
function weighted<T>(entries: [T, number][]): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [value, w] of entries) {
    r -= w;
    if (r <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

const iso = (d: Date) => format(d, "yyyy-MM-dd");
const dayOffset = (n: number) => iso(addDays(new Date(), n));
function stamp(offsetDays: number, hour = 9, minute = 0): string {
  const d = addDays(new Date(), offsetDays);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}
const pad = (n: number) => String(n).padStart(2, "0");
const phone = () => `+1 (555) 01${pad(int(0, 99))}-${String(int(1000, 9999))}`;

/* ---------- reference data ---------- */
const DEPARTMENT_DEFS = [
  { name: "Cardiology", code: "CARD", floor: 3, description: "Diagnosis and treatment of heart and vascular conditions, including interventional and preventive cardiology." },
  { name: "Neurology", code: "NEUR", floor: 4, description: "Care for disorders of the brain, spine and nervous system, with stroke and epilepsy programs." },
  { name: "Pediatrics", code: "PEDS", floor: 2, description: "Comprehensive medical care for infants, children and adolescents." },
  { name: "Emergency", code: "EMER", floor: 1, description: "24/7 emergency and trauma care with rapid triage and resuscitation capability." },
  { name: "Orthopedics", code: "ORTH", floor: 5, description: "Musculoskeletal care including joint replacement, fracture management and sports medicine." },
  { name: "Radiology", code: "RADI", floor: 1, description: "Advanced diagnostic imaging: MRI, CT, ultrasound and interventional radiology." },
  { name: "General Surgery", code: "SURG", floor: 5, description: "Elective and urgent surgical procedures with minimally invasive options." },
  { name: "Internal Medicine", code: "INTM", floor: 2, description: "Adult primary and specialty care for complex and chronic conditions." },
  { name: "Intensive Care Unit", code: "ICU", floor: 6, description: "Critical care for patients requiring continuous monitoring and life support." },
] as const;

const DOCTOR_DEFS: { name: string; spec: string; dept: number; years: number; fee: number; quals: string }[] = [
  { name: "Dr. Amelia Hartwell", spec: "Interventional Cardiologist", dept: 0, years: 18, fee: 280, quals: "MD, FACC" },
  { name: "Dr. Rohan Mehta", spec: "Cardiac Electrophysiologist", dept: 0, years: 12, fee: 260, quals: "MD, DM Cardiology" },
  { name: "Dr. Sofia Alvarez", spec: "Neurologist", dept: 1, years: 14, fee: 250, quals: "MD, PhD Neuroscience" },
  { name: "Dr. Daniel Okafor", spec: "Neurosurgeon", dept: 1, years: 20, fee: 320, quals: "MD, FRCS" },
  { name: "Dr. Priya Raman", spec: "General Pediatrician", dept: 2, years: 9, fee: 150, quals: "MD, FAAP" },
  { name: "Dr. Lucas Bennett", spec: "Neonatologist", dept: 2, years: 11, fee: 190, quals: "MD, Neonatal Fellowship" },
  { name: "Dr. Marcus Reed", spec: "Emergency Physician", dept: 3, years: 15, fee: 200, quals: "MD, FACEP" },
  { name: "Dr. Hannah Kim", spec: "Trauma Specialist", dept: 3, years: 8, fee: 210, quals: "MD, ATLS Instructor" },
  { name: "Dr. Viktor Novak", spec: "Orthopedic Surgeon", dept: 4, years: 22, fee: 300, quals: "MD, FAAOS" },
  { name: "Dr. Isabelle Laurent", spec: "Diagnostic Radiologist", dept: 5, years: 13, fee: 230, quals: "MD, FRCR" },
  { name: "Dr. Samuel Adeyemi", spec: "General Surgeon", dept: 6, years: 17, fee: 290, quals: "MD, FACS" },
  { name: "Dr. Grace Nakamura", spec: "Laparoscopic Surgeon", dept: 6, years: 10, fee: 270, quals: "MD, MS Surgery" },
  { name: "Dr. Elena Petrova", spec: "Internist", dept: 7, years: 16, fee: 180, quals: "MD, FACP" },
  { name: "Dr. Omar Haddad", spec: "Endocrinologist", dept: 7, years: 7, fee: 200, quals: "MD, Endocrinology Fellowship" },
  { name: "Dr. Natalie Brooks", spec: "Intensivist", dept: 8, years: 12, fee: 310, quals: "MD, FCCM" },
  { name: "Dr. Tobias Lindgren", spec: "Critical Care Physician", dept: 8, years: 9, fee: 290, quals: "MD, EDIC" },
];

const FIRST_NAMES = ["Liam", "Olivia", "Noah", "Emma", "Ethan", "Ava", "Mason", "Sophia", "Lucas", "Isabella", "Logan", "Mia", "Elijah", "Charlotte", "Aiden", "Amelia", "James", "Harper", "Benjamin", "Evelyn", "Henry", "Abigail", "Jack", "Ella", "Owen", "Scarlett", "Leo", "Grace", "Caleb", "Chloe", "Nathan", "Zoe", "Isaac", "Nora", "Gabriel", "Layla", "Julian", "Hazel", "Miles", "Violet", "Adrian", "Aurora", "Tariq", "Mei", "Ravi", "Fatima", "Diego", "Yuki", "Kwame", "Lena"];
const LAST_NAMES = ["Anderson", "Brooks", "Carter", "Dawson", "Ellis", "Foster", "Gray", "Hughes", "Ibarra", "Jensen", "Keller", "Lopez", "Morgan", "Nguyen", "Owens", "Patel", "Quinn", "Rivera", "Sato", "Turner", "Underwood", "Vasquez", "Walker", "Xu", "Young", "Zimmerman", "Abbott", "Bishop", "Cole", "Delgado"];
const STREETS = ["Maple Avenue", "Cedar Lane", "Riverside Drive", "Willow Street", "Highland Road", "Lakeview Court", "Sunset Boulevard", "Orchard Way", "Elm Street", "Parkside Terrace"];
const CITIES = ["Brookfield, NY 10001", "Riverton, CA 90001", "Lakewood, TX 75001", "Fairview, WA 98001", "Oakdale, IL 60001", "Springdale, OH 43001"];
const BLOOD: BloodGroup[] = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const HISTORY = ["Hypertension", "Type 2 Diabetes", "Asthma", "Hyperlipidemia", "Appendectomy (2015)", "Migraine", "Osteoarthritis", "GERD", "Seasonal allergic rhinitis", "Hypothyroidism", "Anxiety disorder", "Fractured wrist (2018)"];
const ALLERGIES = ["Penicillin", "Peanuts", "Latex", "Shellfish", "Sulfa drugs", "Pollen", "Dust mites", "Ibuprofen"];
const MEDICATIONS: Medication[] = [
  { name: "Lisinopril", dosage: "10 mg", frequency: "Once daily" },
  { name: "Metformin", dosage: "500 mg", frequency: "Twice daily" },
  { name: "Atorvastatin", dosage: "20 mg", frequency: "Once nightly" },
  { name: "Albuterol inhaler", dosage: "90 mcg", frequency: "As needed" },
  { name: "Omeprazole", dosage: "20 mg", frequency: "Once daily" },
  { name: "Levothyroxine", dosage: "75 mcg", frequency: "Once daily" },
  { name: "Amoxicillin", dosage: "500 mg", frequency: "Three times daily" },
  { name: "Aspirin", dosage: "81 mg", frequency: "Once daily" },
];

const REASONS: Record<AppointmentType, string[]> = {
  Consultation: ["Chest discomfort evaluation", "Recurring headaches", "Persistent cough", "Joint pain assessment", "Abdominal pain"],
  "Follow-up": ["Post-treatment review", "Blood pressure follow-up", "Medication adjustment", "Post-operative check"],
  "Check-up": ["Annual physical exam", "Routine wellness screening", "Pediatric growth check"],
  Emergency: ["Acute chest pain", "Suspected fracture", "High fever and dehydration"],
  "Surgery Consult": ["Hernia repair consultation", "Knee replacement evaluation", "Gallbladder surgery planning"],
  "Lab Test": ["Fasting blood panel", "Thyroid function test", "HbA1c monitoring"],
  Imaging: ["MRI lumbar spine", "CT chest", "Echocardiogram", "Abdominal ultrasound"],
};

const DIAGNOSES: [string, string][] = [
  ["Essential hypertension", "Sustained elevated blood pressure readings across three visits. Lifestyle counselling and pharmacotherapy initiated."],
  ["Type 2 diabetes mellitus", "HbA1c above target. Dietary plan reviewed and oral therapy adjusted."],
  ["Acute bronchitis", "Productive cough for 6 days, clear chest imaging. Supportive care recommended."],
  ["Lumbar disc herniation", "MRI shows L4-L5 herniation with mild nerve root impingement."],
  ["Community-acquired pneumonia", "Right lower lobe infiltrate on imaging. Started empirical antibiotic therapy."],
  ["Migraine with aura", "Frequent episodes with visual aura. Trigger diary and preventive therapy discussed."],
  ["Atrial fibrillation", "Irregular rhythm confirmed on ECG. Rate control and anticoagulation assessment started."],
  ["Acute appendicitis", "Right iliac fossa pain with raised inflammatory markers. Surgical review arranged."],
];
const TREATMENTS: [string, string][] = [
  ["Physiotherapy program", "Six-week structured physiotherapy plan with weekly reviews."],
  ["Laparoscopic procedure", "Uncomplicated procedure performed under general anaesthesia. Recovery monitored overnight."],
  ["IV fluid & antibiotic therapy", "48-hour intravenous therapy with daily response assessment."],
  ["Cardiac rehabilitation", "Supervised exercise and education sessions, three times weekly."],
  ["Oxygen therapy", "Supplemental oxygen titrated to maintain saturation above 94%."],
];
const NOTES: [string, string][] = [
  ["Progress note", "Patient reports improvement in symptoms. Vitals stable. Continue current management plan."],
  ["Discharge planning", "Home care instructions reviewed with patient and family. Follow-up arranged in two weeks."],
  ["Consultation note", "Detailed history taken. Examination unremarkable apart from findings noted above."],
  ["Rounds note", "Overnight course uneventful. Appetite improving, mobilising with assistance."],
];
const MEDICATION_RECORDS: (Medication & { duration: string })[] = [
  { name: "Amoxicillin", dosage: "500 mg", frequency: "Three times daily", duration: "7 days" },
  { name: "Ibuprofen", dosage: "400 mg", frequency: "Every 8 hours as needed", duration: "5 days" },
  { name: "Metoprolol", dosage: "25 mg", frequency: "Twice daily", duration: "30 days" },
  { name: "Pantoprazole", dosage: "40 mg", frequency: "Once daily", duration: "14 days" },
  { name: "Prednisone", dosage: "20 mg", frequency: "Once daily", duration: "5 days" },
];

function labPanel(): { title: string; results: LabResult[] } {
  const panel = int(0, 2);
  if (panel === 0) {
    const hb = 10 + rand() * 6;
    const wbc = 3.5 + rand() * 9;
    const plt = 140 + rand() * 300;
    return {
      title: "Complete Blood Count",
      results: [
        { test: "Hemoglobin", value: hb.toFixed(1), unit: "g/dL", range: "12.0 – 16.0", flag: hb < 12 ? "Low" : hb > 16 ? "High" : "Normal" },
        { test: "WBC Count", value: wbc.toFixed(1), unit: "×10³/µL", range: "4.0 – 11.0", flag: wbc < 4 ? "Low" : wbc > 11 ? "High" : "Normal" },
        { test: "Platelets", value: plt.toFixed(0), unit: "×10³/µL", range: "150 – 400", flag: plt < 150 ? "Low" : plt > 400 ? "High" : "Normal" },
      ],
    };
  }
  if (panel === 1) {
    const chol = 150 + rand() * 120;
    const ldl = 70 + rand() * 100;
    const hdl = 35 + rand() * 40;
    return {
      title: "Lipid Panel",
      results: [
        { test: "Total Cholesterol", value: chol.toFixed(0), unit: "mg/dL", range: "< 200", flag: chol >= 200 ? "High" : "Normal" },
        { test: "LDL", value: ldl.toFixed(0), unit: "mg/dL", range: "< 130", flag: ldl >= 130 ? "High" : "Normal" },
        { test: "HDL", value: hdl.toFixed(0), unit: "mg/dL", range: "≥ 40", flag: hdl < 40 ? "Low" : "Normal" },
      ],
    };
  }
  const glu = 70 + rand() * 90;
  const a1c = 4.8 + rand() * 4;
  const creat = 0.6 + rand() * 1.1;
  return {
    title: "Metabolic Panel",
    results: [
      { test: "Fasting Glucose", value: glu.toFixed(0), unit: "mg/dL", range: "70 – 99", flag: glu > 99 ? "High" : "Normal" },
      { test: "HbA1c", value: a1c.toFixed(1), unit: "%", range: "< 5.7", flag: a1c >= 5.7 ? "High" : "Normal" },
      { test: "Creatinine", value: creat.toFixed(2), unit: "mg/dL", range: "0.6 – 1.2", flag: creat > 1.2 ? "High" : "Normal" },
    ],
  };
}

/* ---------- builders ---------- */
export interface SeedData {
  departments: Department[];
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appointment[];
  beds: Bed[];
  records: MedicalRecord[];
  staff: StaffMember[];
  invoices: Invoice[];
  activities: Activity[];
}

function buildSeed(): SeedData {
  const doctors: Doctor[] = DOCTOR_DEFS.map((d, i) => ({
    id: `DOC-${1001 + i}`,
    fullName: d.name,
    specialization: d.spec,
    departmentId: `DEP-${1001 + d.dept}`,
    experience: d.years,
    phone: phone(),
    email: `${d.name.replace("Dr. ", "").toLowerCase().replace(/\s+/g, ".")}@medicore.demo`,
    status: i === 5 ? "On Leave" : i === 3 || i === 10 ? "In Surgery" : i === 13 ? "Off Duty" : "Available",
    consultationFee: d.fee,
    qualifications: d.quals,
    bio: `${d.name} is a ${d.spec.toLowerCase()} with ${d.years} years of clinical experience, known for patient-centred care and evidence-based practice.`,
    createdAt: stamp(-400 + i * 3),
  }));

  const departments: Department[] = DEPARTMENT_DEFS.map((d, i) => ({
    id: `DEP-${1001 + i}`,
    name: d.name,
    code: d.code,
    description: d.description,
    headDoctorId: doctors.find((doc) => doc.departmentId === `DEP-${1001 + i}`)?.id ?? "",
    floor: d.floor,
    phone: `+1 (555) 02${pad(i * 7 + 10)}-${1000 + i * 111}`,
    status: "Active",
    createdAt: stamp(-500 + i),
  }));

  const pediatricDocs = doctors.filter((d) => d.departmentId === "DEP-1003");
  const adultDocs = doctors.filter((d) => d.departmentId !== "DEP-1003");

  /* beds: 5 per clinical department (no beds for Radiology) */
  const bedDepts = [0, 1, 2, 3, 4, 6, 7, 8];
  const beds: Bed[] = [];
  let bedCounter = 1;
  for (const di of bedDepts) {
    const dept = departments[di];
    for (let k = 0; k < 5; k++) {
      const type: BedType =
        di === 8 ? "ICU" : di === 3 ? "Emergency" : di === 2 ? "Pediatric" : k % 2 === 0 ? "General" : "Private";
      const roomIndex = Math.floor(k / 2) + 1;
      const rates: Record<BedType, number> = { General: 340, Private: 520, ICU: 1450, Emergency: 600, Pediatric: 400 };
      beds.push({
        id: `BED-${1000 + bedCounter}`,
        roomNumber: `${dept.floor}${pad(di * 3 + roomIndex)}`,
        label: `Bed ${String.fromCharCode(65 + (k % 2))}`,
        departmentId: dept.id,
        type,
        status: "Available",
        patientId: null,
        dailyRate: rates[type],
        floor: dept.floor,
        assignedAt: null,
      });
      bedCounter++;
    }
  }

  /* patients */
  const usedNames = new Set<string>();
  const patients: Patient[] = [];
  for (let i = 0; i < 56; i++) {
    let fullName = "";
    do {
      fullName = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    } while (usedNames.has(fullName));
    usedNames.add(fullName);

    const isChild = chance(0.12);
    const doctor = isChild ? pick(pediatricDocs) : pick(adultDocs);
    const age = isChild ? int(1, 15) : int(19, 88);
    const dob = iso(subDays(subYears(new Date(), age), int(0, 360)));
    const status = weighted<PatientStatus>([
      ["Admitted", 0.24],
      ["Under Observation", 0.1],
      ["Critical", 0.08],
      ["Outpatient", 0.33],
      ["Discharged", 0.25],
    ]);
    const inpatient = (INPATIENT_STATUSES as readonly string[]).includes(status);
    const gender: Gender = weighted<Gender>([["Male", 0.48], ["Female", 0.5], ["Other", 0.02]]);
    const contactLast = fullName.split(" ")[1];
    const patient: Patient = {
      id: `PT-${1001 + i}`,
      fullName,
      dob,
      gender,
      phone: phone(),
      email: `${fullName.toLowerCase().replace(/\s+/g, ".")}@example.com`,
      address: `${int(12, 980)} ${pick(STREETS)}, ${pick(CITIES)}`,
      bloodGroup: pick(BLOOD),
      emergencyContactName: `${pick(FIRST_NAMES)} ${contactLast}`,
      emergencyContactPhone: phone(),
      doctorId: doctor.id,
      departmentId: doctor.departmentId,
      admissionDate: dayOffset(-(inpatient ? int(1, 12) : int(1, 175))),
      status,
      medicalHistory: isChild ? (chance(0.4) ? ["Asthma"] : []) : Array.from(new Set(Array.from({ length: int(0, 3) }, () => pick(HISTORY)))),
      allergies: chance(0.45) ? Array.from(new Set(Array.from({ length: int(1, 2) }, () => pick(ALLERGIES)))) : [],
      medications: isChild ? [] : Array.from(new Set(Array.from({ length: int(0, 3) }, () => pick(MEDICATIONS)))),
      createdAt: stamp(-int(1, 175)),
    };
    if (status === "Discharged") {
      // 1–6 day stay, capped at today (index-based on purpose: no extra RNG draw)
      const left = addDays(parseISO(patient.admissionDate), (i % 6) + 1);
      patient.dischargedAt = iso(left > new Date() ? new Date() : left);
    }
    patients.push(patient);
  }

  /* bed assignments for inpatients */
  for (const patient of patients) {
    if (!(INPATIENT_STATUSES as readonly string[]).includes(patient.status)) continue;
    const bed = beds.find((b) => b.status === "Available" && b.departmentId === patient.departmentId);
    if (!bed) {
      patient.status = "Outpatient";
      continue;
    }
    bed.status = "Occupied";
    bed.patientId = patient.id;
    bed.assignedAt = new Date(`${patient.admissionDate}T10:00:00`).toISOString();
  }
  for (const bed of beds) {
    if (bed.status === "Available") {
      const r = rand();
      bed.status = r < 0.12 ? "Reserved" : r < 0.2 ? "Maintenance" : "Available";
    }
  }

  /* appointments */
  const appointments: Appointment[] = [];
  const slotKeys = new Set<string>();
  const nowHM = `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
  const addAppointment = (offset: number) => {
    const patient = pick(patients);
    const doctor = chance(0.7) ? doctors.find((d) => d.id === patient.doctorId) ?? pick(doctors) : pick(doctors);
    const date = dayOffset(offset);
    const time = pick(TIME_SLOTS);
    const key = `${doctor.id}|${date}|${time}`;
    if (slotKeys.has(key)) return;
    slotKeys.add(key);
    const type = weighted<AppointmentType>([
      ["Consultation", 0.32], ["Follow-up", 0.22], ["Check-up", 0.14], ["Emergency", 0.06], ["Surgery Consult", 0.08], ["Lab Test", 0.08], ["Imaging", 0.1],
    ]);
    let status: AppointmentStatus;
    if (offset < 0) status = weighted<AppointmentStatus>([["Completed", 0.76], ["Cancelled", 0.12], ["No Show", 0.12]]);
    else if (offset === 0) status = time < nowHM ? "Completed" : chance(0.6) ? "Confirmed" : "Scheduled";
    else status = weighted<AppointmentStatus>([["Scheduled", 0.5], ["Confirmed", 0.42], ["Cancelled", 0.08]]);
    appointments.push({
      id: `APT-${1001 + appointments.length}`,
      patientId: patient.id,
      doctorId: doctor.id,
      departmentId: doctor.departmentId,
      date,
      time,
      type,
      reason: pick(REASONS[type]),
      status,
      createdAt: stamp(offset - int(1, 6)),
    });
  };
  for (let i = 0; i < 110; i++) addAppointment(int(-60, 14));
  for (let i = 0; i < 40 && appointments.filter((a) => a.date === dayOffset(0)).length < 9; i++) addAppointment(0);

  /* medical records */
  const records: MedicalRecord[] = [];
  for (const patient of patients) {
    const count = int(1, 3);
    for (let k = 0; k < count; k++) {
      const type = pick<RecordType>(["Diagnosis", "Treatment", "Medication", "Lab Result", "Doctor Note"]);
      const span = Math.max(1, Math.round((Date.now() - new Date(`${patient.admissionDate}T00:00:00`).getTime()) / 86400000));
      const date = dayOffset(-int(0, span));
      let title = "";
      let description = "";
      let labResults: LabResult[] = [];
      let medication: MedicalRecord["medication"] = null;
      if (type === "Diagnosis") [title, description] = pick(DIAGNOSES);
      else if (type === "Treatment") [title, description] = pick(TREATMENTS);
      else if (type === "Doctor Note") [title, description] = pick(NOTES);
      else if (type === "Medication") {
        medication = pick(MEDICATION_RECORDS);
        title = `${medication.name} prescribed`;
        description = "Prescription issued after clinical review. Patient counselled on dosage and side effects.";
      } else {
        const panel = labPanel();
        title = panel.title;
        labResults = panel.results;
        description = "Laboratory results reviewed by the attending physician. Abnormal values flagged for follow-up.";
      }
      records.push({
        id: `MR-${1001 + records.length}`,
        patientId: patient.id,
        doctorId: patient.doctorId,
        date,
        type,
        title,
        description,
        labResults,
        medication,
        createdAt: new Date(`${date}T09:00:00`).toISOString(),
      });
    }
  }

  /* staff */
  const staff: StaffMember[] = doctors.map((d, i) => ({
    id: `STF-${1001 + i}`,
    doctorId: d.id,
    fullName: d.fullName,
    role: "Doctor",
    jobTitle: d.specialization,
    departmentId: d.departmentId,
    phone: d.phone,
    email: d.email,
    status: d.status === "On Leave" ? "On Leave" : "Active",
    shift: "Rotating",
    hireDate: dayOffset(-365 * Math.min(d.experience, 9) - i * 11),
    createdAt: d.createdAt,
  }));
  const otherStaff: [string, StaffRole, string, number, Shift][] = [
    ["Rachel Whitfield", "Nurse", "Head Nurse", 0, "Morning"],
    ["Jonas Müller", "Nurse", "Registered Nurse", 8, "Night"],
    ["Aaliyah Brown", "Nurse", "ICU Nurse", 8, "Evening"],
    ["Carlos Medina", "Nurse", "ER Nurse", 3, "Night"],
    ["Mei Ling Zhao", "Nurse", "Pediatric Nurse", 2, "Morning"],
    ["Tom Fletcher", "Nurse", "Surgical Nurse", 6, "Morning"],
    ["Hana Ito", "Nurse", "Neuro Nurse", 1, "Evening"],
    ["Brianna Cole", "Receptionist", "Front Desk Lead", 7, "Morning"],
    ["Devon Price", "Receptionist", "Admissions Coordinator", 3, "Evening"],
    ["Sara Lindqvist", "Receptionist", "Appointments Desk", 2, "Morning"],
    ["Ahmed Farouk", "Technician", "MRI Technologist", 5, "Morning"],
    ["Priscilla Ng", "Technician", "Radiology Technician", 5, "Evening"],
    ["Walter Banks", "Technician", "Lab Technician", 7, "Morning"],
    ["Nia Johnson", "Technician", "Cardiac Sonographer", 0, "Morning"],
    ["Oscar Duarte", "Technician", "Orthopedic Technician", 4, "Rotating"],
    ["Margaret Hale", "Administrator", "Hospital Administrator", 7, "Morning"],
    ["Ibrahim Sesay", "Administrator", "Billing Manager", 7, "Morning"],
    ["Clara Voss", "Administrator", "HR Coordinator", 7, "Morning"],
    ["Peter Lang", "Pharmacist", "Chief Pharmacist", 7, "Morning"],
    ["Yara Haddad", "Pharmacist", "Clinical Pharmacist", 8, "Evening"],
  ];
  otherStaff.forEach(([name, role, jobTitle, dept, shift], i) => {
    staff.push({
      id: `STF-${1001 + staff.length}`,
      doctorId: null,
      fullName: name,
      role,
      jobTitle,
      departmentId: `DEP-${1001 + dept}`,
      phone: phone(),
      email: `${name.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, ".")}@medicore.demo`,
      status: i === 4 ? "On Leave" : i === 12 ? "Probation" : "Active",
      shift,
      hireDate: dayOffset(-int(60, 2600)),
      createdAt: stamp(-int(60, 400)),
    });
  });

  /* invoices */
  const invoices: Invoice[] = [];
  let paymentCounter = 1;
  for (let i = 0; i < 46; i++) {
    const patient = pick(patients);
    const outcome = weighted<"paid" | "partial" | "unpaid">([["paid", 0.5], ["partial", 0.18], ["unpaid", 0.32]]);
    const issueAgo = outcome === "partial" ? int(2, 24) : int(1, 160);
    const items: InvoiceItem[] = Array.from({ length: int(1, 4) }, () => {
      const service = pick(SERVICE_CATALOG);
      return { description: service.description, quantity: service.price > 1000 ? int(1, 3) : int(1, 4), unitPrice: service.price };
    });
    const invoice: Invoice = {
      id: `INV-${1001 + i}`,
      patientId: patient.id,
      doctorId: patient.doctorId,
      issueDate: dayOffset(-issueAgo),
      dueDate: dayOffset(-issueAgo + 30),
      items,
      discount: chance(0.2) ? 50 : 0,
      taxRate: 5,
      notes: "",
      payments: [],
      createdAt: stamp(-issueAgo),
    };
    const subtotal = items.reduce((s, it) => s + it.quantity * it.unitPrice, 0);
    const total = Math.round(Math.max(0, subtotal - invoice.discount) * 1.05 * 100) / 100;
    const methods: PaymentMethod[] = ["Card", "Cash", "Insurance", "Bank Transfer"];
    const payDate = (n: number) => dayOffset(-Math.max(0, issueAgo - n));
    const makePayment = (amount: number, n: number): Payment => ({
      id: `PAY-${1000 + paymentCounter++}`,
      date: payDate(n),
      amount: Math.round(amount * 100) / 100,
      method: pick(methods),
    });
    if (outcome === "paid") {
      if (chance(0.3) && total > 200) {
        const first = total * 0.5;
        invoice.payments.push(makePayment(first, 1), makePayment(total - Math.round(first * 100) / 100, Math.min(issueAgo, 10)));
      } else invoice.payments.push(makePayment(total, int(0, 12)));
    } else if (outcome === "partial") invoice.payments.push(makePayment(total * (0.3 + rand() * 0.4), 1));
    invoices.push(invoice);
  }

  /* activity feed */
  const activities: Activity[] = [];
  const recentInpatients = patients
    .filter((p) => (INPATIENT_STATUSES as readonly string[]).includes(p.status))
    .sort((a, b) => b.admissionDate.localeCompare(a.admissionDate))
    .slice(0, 4);
  recentInpatients.forEach((p, i) => {
    const dept = departments.find((d) => d.id === p.departmentId)?.name ?? "the hospital";
    activities.push({ id: `ACT-${activities.length + 1}`, message: `${p.fullName} was admitted to ${dept}`, kind: "patient", timestamp: stamp(-i, 14 - i, 20) });
  });
  invoices
    .filter((inv) => inv.payments.length > 0)
    .slice(0, 2)
    .forEach((inv, i) => {
      activities.push({ id: `ACT-${activities.length + 1}`, message: `Payment received for invoice ${inv.id}`, kind: "billing", timestamp: stamp(-i, 11, 5) });
    });
  appointments
    .filter((a) => a.status === "Completed")
    .slice(0, 2)
    .forEach((a, i) => {
      activities.push({ id: `ACT-${activities.length + 1}`, message: `Appointment ${a.id} marked as completed`, kind: "appointment", timestamp: stamp(-i, 9, 40) });
    });
  activities.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

  return { departments, doctors, patients, appointments, beds, records, staff, invoices, activities };
}

let cached: SeedData | null = null;
export function getSeed(): SeedData {
  if (!cached) cached = buildSeed();
  return cached;
}

export const DEMO_CREDENTIALS = { email: "demo@medicore.app", password: "Demo@1234" } as const;

export function buildDemoAccount(): Account {
  return {
    id: "USR-1001",
    fullName: "Dr. Alexandra Morgan",
    email: DEMO_CREDENTIALS.email,
    password: DEMO_CREDENTIALS.password,
    phone: "+1 (555) 0100-2000",
    role: "Chief Medical Administrator",
    title: "Hospital Administration",
    avatar: null,
    createdAt: new Date("2024-01-15T09:00:00").toISOString(),
  };
}
