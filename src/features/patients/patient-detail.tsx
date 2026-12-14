"use client";

import { AlertTriangle, ArrowLeft, BedDouble, Calendar, Droplets, Mail, MapPin, Pencil, Phone, Pill, Trash2, UserX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonClasses } from "@/components/ui/button-styles";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/modal";
import { Avatar, DetailItem, EmptyState, Tabs } from "@/components/ui/misc";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { invoiceStatus, invoiceTotal } from "@/lib/billing";
import { calcAge, formatCurrency, formatDate, formatTime } from "@/lib/utils";
import { RecordItem } from "@/features/records/record-item";
import { deletePatient } from "@/services/hospital";
import { useAppointmentsStore, useBedsStore, useBillingStore, usePatientsStore, useRecordsStore } from "@/stores";
import { PatientFormModal } from "./patient-form";

type Tab = "overview" | "medical" | "appointments" | "records" | "notes" | "billing";

export function PatientDetail({ id }: { id: string }) {
  const router = useRouter();
  const patient = usePatientsStore((s) => s.items.find((p) => p.id === id));
  const appointments = useAppointmentsStore((s) => s.items);
  const records = useRecordsStore((s) => s.items);
  const invoices = useBillingStore((s) => s.items);
  const beds = useBedsStore((s) => s.items);
  const dir = useDirectory();
  const [tab, setTab] = useState<Tab>("overview");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const mine = useMemo(
    () => ({
      appointments: appointments.filter((a) => a.patientId === id).sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`)),
      records: records.filter((r) => r.patientId === id).sort((a, b) => b.date.localeCompare(a.date)),
      invoices: invoices.filter((i) => i.patientId === id),
      bed: beds.find((b) => b.patientId === id),
    }),
    [appointments, records, invoices, beds, id],
  );

  const deleteMutation = useSimulatedAction<string>({
    action: (pid) => deletePatient(pid),
    success: "Patient deleted",
    onDone: () => router.replace("/patients"),
  });

  if (!patient) {
    // Deleting from this page removes the record a moment before the redirect lands: don't flash "not found".
    if (deleteMutation.isPending || deleteMutation.isSuccess) return null;
    return (
      <EmptyState
        icon={<UserX className="size-6" />}
        title="Patient not found"
        description="This patient may have been deleted or the link is incorrect."
        action={
          <Link href="/patients" className={buttonClasses({ variant: "secondary" })}>
            <ArrowLeft className="size-4" /> Back to patients
          </Link>
        }
      />
    );
  }

  const notes = mine.records.filter((r) => r.type === "Doctor Note");

  return (
    <div className="space-y-6">
      <Link href="/patients" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> Back to patients
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={patient.fullName} size="lg" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-fg sm:text-2xl">{patient.fullName}</h1>
                <StatusBadge status={patient.status} />
              </div>
              <p className="mt-1 text-sm text-muted">
                {patient.id} · {calcAge(patient.dob)} yrs · {patient.gender} · Blood {patient.bloodGroup}
              </p>
              {patient.allergies.length > 0 && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-danger/10 px-2 py-1 text-xs text-ink-danger">
                  <AlertTriangle className="size-3.5" /> Allergies: {patient.allergies.join(", ")}
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          </div>
        </div>
      </Card>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "medical", label: "Medical profile" },
          { id: "appointments", label: "Appointments", count: mine.appointments.length },
          { id: "records", label: "Records", count: mine.records.length },
          { id: "notes", label: "Doctor notes", count: notes.length },
          { id: "billing", label: "Billing", count: mine.invoices.length },
        ]}
      />

      {tab === "overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader title="Personal information" />
            <dl className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
              <DetailItem label="Date of birth">
                <span className="inline-flex items-center gap-2"><Calendar className="size-4 text-muted" />{formatDate(patient.dob)} ({calcAge(patient.dob)} yrs)</span>
              </DetailItem>
              <DetailItem label="Blood group">
                <span className="inline-flex items-center gap-2"><Droplets className="size-4 text-ink-danger" />{patient.bloodGroup}</span>
              </DetailItem>
              <DetailItem label="Phone">
                <span className="inline-flex items-center gap-2"><Phone className="size-4 text-muted" />{patient.phone}</span>
              </DetailItem>
              <DetailItem label="Email">
                <span className="inline-flex items-center gap-2"><Mail className="size-4 text-muted" />{patient.email}</span>
              </DetailItem>
              <div className="sm:col-span-2">
                <DetailItem label="Address">
                  <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-muted" />{patient.address}</span>
                </DetailItem>
              </div>
              <DetailItem label="Emergency contact">{patient.emergencyContactName}</DetailItem>
              <DetailItem label="Emergency phone">{patient.emergencyContactPhone}</DetailItem>
            </dl>
          </Card>
          <Card>
            <CardHeader title="Care team" />
            <dl className="space-y-5 p-5">
              <DetailItem label="Assigned doctor">
                {patient.doctorId ? <Link className="text-ink-primary hover:underline" href={`/doctors/${patient.doctorId}`}>{dir.doctorName(patient.doctorId)}</Link> : "Unassigned"}
              </DetailItem>
              <DetailItem label="Department">{dir.departmentName(patient.departmentId)}</DetailItem>
              <DetailItem label="Admission date">{formatDate(patient.admissionDate)}</DetailItem>
              {patient.status === "Discharged" && patient.dischargedAt && <DetailItem label="Discharge date">{formatDate(patient.dischargedAt)}</DetailItem>}
              <DetailItem label="Bed assignment">
                {mine.bed ? (
                  <span className="inline-flex items-center gap-2"><BedDouble className="size-4 text-muted" /> Room {mine.bed.roomNumber} · {mine.bed.label}</span>
                ) : (
                  "Not admitted to a bed"
                )}
              </DetailItem>
            </dl>
          </Card>
        </div>
      )}

      {tab === "medical" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader title="Medical history" description="Simulated" />
            <div className="flex flex-wrap gap-2 p-5">
              {patient.medicalHistory.length === 0 ? <p className="text-sm text-muted">No recorded history.</p> : patient.medicalHistory.map((h, i) => <Badge key={`${h}-${i}`} tone="primary">{h}</Badge>)}
            </div>
          </Card>
          <Card>
            <CardHeader title="Allergies" description="Simulated" />
            <div className="flex flex-wrap gap-2 p-5">
              {patient.allergies.length === 0 ? <p className="text-sm text-muted">No known allergies.</p> : patient.allergies.map((a, i) => <Badge key={`${a}-${i}`} tone="danger">{a}</Badge>)}
            </div>
          </Card>
          <Card>
            <CardHeader title="Current medications" description="Simulated" />
            <ul className="space-y-3 p-5">
              {patient.medications.length === 0 && <li className="text-sm text-muted">No active medications.</li>}
              {patient.medications.map((m, i) => (
                <li key={`${m.name}-${i}`} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 items-center justify-center rounded-lg bg-secondary/15 text-ink-secondary"><Pill className="size-4" /></span>
                  <div>
                    <p className="text-sm font-medium text-fg">{m.name}</p>
                    <p className="text-xs text-muted">{m.dosage} · {m.frequency}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}

      {tab === "appointments" && (
        <Card>
          <CardHeader title="Appointment history" description={`${mine.appointments.length} appointment(s)`} action={<Link href="/appointments" className="text-xs font-medium text-ink-primary hover:underline">Manage appointments</Link>} />
          <ul className="divide-y divide-line p-2 pt-3">
            {mine.appointments.length === 0 && <li className="px-3 py-10 text-center text-sm text-muted">No appointments on record.</li>}
            {mine.appointments.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg">{a.type} · {a.reason}</p>
                  <p className="text-xs text-muted">{formatDate(a.date)} at {formatTime(a.time)} · {dir.doctorName(a.doctorId)} · {a.id}</p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      {tab === "records" && (
        <div className="space-y-3">
          {mine.records.length === 0 && <EmptyState icon={<Pill className="size-6" />} title="No medical records" description="Records for this patient will appear here." />}
          {mine.records.map((r) => <RecordItem key={r.id} record={r} doctorName={dir.doctorName(r.doctorId)} />)}
        </div>
      )}

      {tab === "notes" && (
        <div className="space-y-3">
          {notes.length === 0 && <EmptyState icon={<Pill className="size-6" />} title="No doctor notes" description="Doctor notes (simulated) will appear here." />}
          {notes.map((r) => <RecordItem key={r.id} record={r} doctorName={dir.doctorName(r.doctorId)} />)}
        </div>
      )}

      {tab === "billing" && (
        <Card>
          <CardHeader title="Invoices" action={<Link href="/billing" className="text-xs font-medium text-ink-primary hover:underline">Open billing</Link>} />
          <ul className="divide-y divide-line p-2 pt-3">
            {mine.invoices.length === 0 && <li className="px-3 py-10 text-center text-sm text-muted">No invoices for this patient.</li>}
            {mine.invoices.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-fg">{i.id}</p>
                  <p className="text-xs text-muted">Issued {formatDate(i.issueDate)} · Due {formatDate(i.dueDate)}</p>
                </div>
                <span className="text-sm font-semibold text-fg">{formatCurrency(invoiceTotal(i))}</span>
                <StatusBadge status={invoiceStatus(i)} />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <PatientFormModal open={editing} patient={patient} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={confirmDelete}
        title="Delete patient?"
        message={<><strong className="text-fg">{patient.fullName}</strong> and all linked appointments, records and invoices will be permanently removed.</>}
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(patient.id)}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
