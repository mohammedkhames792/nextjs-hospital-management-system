"use client";

import { ArrowLeft, Briefcase, CalendarCheck, CheckCircle2, Mail, Pencil, Phone, Trash2, UserX, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { DonutChart } from "@/components/charts/charts";
import { StatusBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { buttonClasses } from "@/components/ui/button-styles";
import { Card, CardHeader } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/modal";
import { Avatar, DetailItem, EmptyState, StatCard, Tabs } from "@/components/ui/misc";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { formatCurrency, formatDate, formatTime } from "@/lib/utils";
import { deleteDoctor } from "@/services/hospital";
import { useAppointmentsStore, useDoctorsStore, usePatientsStore } from "@/stores";
import { DoctorFormModal } from "./doctor-form";

type Tab = "appointments" | "patients" | "about";

export function DoctorDetail({ id }: { id: string }) {
  const router = useRouter();
  const doctor = useDoctorsStore((s) => s.items.find((d) => d.id === id));
  const appointments = useAppointmentsStore((s) => s.items);
  const patients = usePatientsStore((s) => s.items);
  const dir = useDirectory();
  const [tab, setTab] = useState<Tab>("appointments");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const mine = useMemo(() => {
    const list = appointments.filter((a) => a.doctorId === id).sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`));
    return {
      appointments: list,
      patients: patients.filter((p) => p.doctorId === id),
      completed: list.filter((a) => a.status === "Completed").length,
      upcoming: list.filter((a) => a.status === "Scheduled" || a.status === "Confirmed").length,
      byStatus: ["Scheduled", "Confirmed", "Completed", "Cancelled", "No Show"]
        .map((status) => ({ name: status, value: list.filter((a) => a.status === status).length }))
        .filter((s) => s.value > 0),
    };
  }, [appointments, patients, id]);

  const deleteMutation = useSimulatedAction<string>({
    action: (did) => deleteDoctor(did),
    success: "Doctor removed",
    onDone: () => router.replace("/doctors"),
  });

  if (!doctor) {
    // Removing from this page deletes the record a moment before the redirect lands: don't flash "not found".
    if (deleteMutation.isPending || deleteMutation.isSuccess) return null;
    return (
      <EmptyState
        icon={<UserX className="size-6" />}
        title="Doctor not found"
        description="This doctor may have been removed."
        action={
          <Link href="/doctors" className={buttonClasses({ variant: "secondary" })}>
            <ArrowLeft className="size-4" /> Back to doctors
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/doctors" className="inline-flex items-center gap-2 text-sm text-muted transition hover:text-fg">
        <ArrowLeft className="size-4" /> Back to doctors
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4">
            <Avatar name={doctor.fullName} size="xl" className="!size-20 !text-2xl" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-fg sm:text-2xl">{doctor.fullName}</h1>
                <StatusBadge status={doctor.status} />
              </div>
              <p className="mt-1 text-sm text-muted">{doctor.specialization} · {dir.departmentName(doctor.departmentId)}</p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5"><Phone className="size-3.5" />{doctor.phone}</span>
                <span className="inline-flex items-center gap-1.5"><Mail className="size-3.5" />{doctor.email}</span>
                <span className="inline-flex items-center gap-1.5"><Briefcase className="size-3.5" />{doctor.experience} years · {doctor.qualifications}</span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setConfirmDelete(true)}>Remove</Button>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total appointments" value={mine.appointments.length} icon={<CalendarCheck className="size-5" />} />
        <StatCard label="Completed" value={mine.completed} icon={<CheckCircle2 className="size-5" />} tone="success" />
        <StatCard label="Upcoming" value={mine.upcoming} icon={<CalendarCheck className="size-5" />} tone="accent" />
        <StatCard label="Assigned patients" value={mine.patients.length} icon={<Users className="size-5" />} tone="secondary" />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Tabs value={tab} onChange={setTab} tabs={[{ id: "appointments", label: "Appointments", count: mine.appointments.length }, { id: "patients", label: "Patients", count: mine.patients.length }, { id: "about", label: "About" }]} />
          {tab === "appointments" && (
            <Card>
              <ul className="divide-y divide-line p-2">
                {mine.appointments.length === 0 && <li className="px-3 py-10 text-center text-sm text-muted">No appointments yet.</li>}
                {mine.appointments.slice(0, 25).map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 px-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-fg">{dir.patientName(a.patientId)}</p>
                      <p className="text-xs text-muted">{formatDate(a.date)} · {formatTime(a.time)} · {a.type} · {a.id}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {tab === "patients" && (
            <Card>
              <ul className="divide-y divide-line p-2">
                {mine.patients.length === 0 && <li className="px-3 py-10 text-center text-sm text-muted">No patients assigned.</li>}
                {mine.patients.map((p) => (
                  <li key={p.id}>
                    <Link href={`/patients/${p.id}`} className="flex items-center gap-3 rounded-xl px-3 py-3 transition hover:bg-elevated">
                      <Avatar name={p.fullName} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-fg">{p.fullName}</p>
                        <p className="text-xs text-muted">{p.id} · admitted {formatDate(p.admissionDate)}</p>
                      </div>
                      <StatusBadge status={p.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {tab === "about" && (
            <Card>
              <dl className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2">
                <DetailItem label="Specialization">{doctor.specialization}</DetailItem>
                <DetailItem label="Department">{dir.departmentName(doctor.departmentId)}</DetailItem>
                <DetailItem label="Qualifications">{doctor.qualifications}</DetailItem>
                <DetailItem label="Consultation fee">{formatCurrency(doctor.consultationFee)}</DetailItem>
                <div className="sm:col-span-2"><DetailItem label="Biography">{doctor.bio}</DetailItem></div>
              </dl>
            </Card>
          )}
        </div>
        <Card>
          <CardHeader title="Appointment statistics" description="Distribution by status" />
          <div className="p-5 pt-2">{mine.byStatus.length ? <DonutChart data={mine.byStatus} height={240} /> : <p className="py-16 text-center text-sm text-muted">No data yet.</p>}</div>
        </Card>
      </div>

      <DoctorFormModal open={editing} doctor={doctor} onClose={() => setEditing(false)} />
      <ConfirmDialog
        open={confirmDelete}
        title="Remove doctor?"
        message={<><strong className="text-fg">{doctor.fullName}</strong> will be removed. Upcoming appointments will be cancelled.</>}
        confirmLabel="Remove doctor"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate(doctor.id)}
        onClose={() => setConfirmDelete(false)}
      />
    </div>
  );
}
