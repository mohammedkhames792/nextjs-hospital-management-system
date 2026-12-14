export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "primary" | "secondary";

export const STATUS_TONES: Record<string, Tone> = {
  // patients
  Admitted: "info",
  Outpatient: "primary",
  "Under Observation": "warning",
  Critical: "danger",
  Discharged: "neutral",
  // doctors / employment / departments
  Available: "success",
  "In Surgery": "warning",
  "On Leave": "warning",
  "Off Duty": "neutral",
  Active: "success",
  Inactive: "neutral",
  Probation: "info",
  Resigned: "neutral",
  // appointments
  Scheduled: "info",
  Confirmed: "primary",
  Completed: "success",
  Cancelled: "danger",
  "No Show": "warning",
  // beds
  Occupied: "primary",
  Reserved: "warning",
  Maintenance: "neutral",
  // billing
  Paid: "success",
  Pending: "info",
  "Partially Paid": "secondary",
  Overdue: "danger",
  // records
  Diagnosis: "danger",
  Treatment: "primary",
  Medication: "secondary",
  "Lab Result": "info",
  "Doctor Note": "neutral",
  // lab flags
  Normal: "success",
  High: "danger",
  Low: "warning",
};

export const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-slate-500/15 text-muted ring-slate-500/25",
  success: "bg-success/15 text-ink-success ring-success/30",
  warning: "bg-warning/15 text-ink-warning ring-warning/30",
  danger: "bg-danger/15 text-ink-danger ring-danger/30",
  info: "bg-accent/15 text-ink-info ring-accent/30",
  primary: "bg-primary/15 text-ink-primary ring-primary/30",
  secondary: "bg-secondary/15 text-ink-secondary ring-secondary/30",
};

export const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-slate-400",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-accent",
  primary: "bg-primary",
  secondary: "bg-secondary",
};

export const CHART_COLORS = ["#6366F1", "#22D3EE", "#10B981", "#F59E0B", "#8B5CF6", "#EF4444", "#EC4899", "#14B8A6", "#94A3B8"];
