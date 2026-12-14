"use client";

import { Briefcase, Download, Mail, Pencil, Phone, Plus, Stethoscope, Trash2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/field";
import { Avatar, EmptyState, FilterBar, PageHeader, SearchInput } from "@/components/ui/misc";
import { ConfirmDialog } from "@/components/ui/modal";
import { DOCTOR_STATUSES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { exportCsv } from "@/lib/csv";
import { formatCurrency } from "@/lib/utils";
import { deleteDoctor, setDoctorStatus } from "@/services/hospital";
import { useAppointmentsStore, usePatientsStore } from "@/stores";
import type { Doctor, DoctorStatus } from "@/types";
import { DoctorFormModal } from "./doctor-form";

export function DoctorsView() {
  const dir = useDirectory();
  const appointments = useAppointmentsStore((s) => s.items);
  const patients = usePatientsStore((s) => s.items);
  const [query, setQuery] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [formState, setFormState] = useState<{ open: boolean; doctor: Doctor | null }>({ open: false, doctor: null });
  const [toDelete, setToDelete] = useState<Doctor | null>(null);

  const deleteMutation = useSimulatedAction<string>({
    action: (id) => deleteDoctor(id),
    success: "Doctor removed. Upcoming appointments were cancelled.",
    onDone: () => setToDelete(null),
  });

  const stats = useMemo(() => {
    const map = new Map<string, { total: number; upcoming: number; patients: number }>();
    for (const d of dir.doctors) {
      const list = appointments.filter((a) => a.doctorId === d.id);
      map.set(d.id, {
        total: list.length,
        upcoming: list.filter((a) => a.status === "Scheduled" || a.status === "Confirmed").length,
        patients: patients.filter((p) => p.doctorId === d.id).length,
      });
    }
    return map;
  }, [dir.doctors, appointments, patients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return dir.doctors.filter((d) => {
      if (q && !`${d.fullName} ${d.specialization} ${d.email} ${d.id}`.toLowerCase().includes(q)) return false;
      if (departmentId && d.departmentId !== departmentId) return false;
      if (status && d.status !== status) return false;
      return true;
    });
  }, [dir.doctors, query, departmentId, status]);

  const handleExport = () => {
    const ok = exportCsv(
      "doctors",
      filtered.map((d) => ({
        ID: d.id,
        Name: d.fullName,
        Specialization: d.specialization,
        Department: dir.departmentName(d.departmentId),
        ExperienceYears: d.experience,
        Phone: d.phone,
        Email: d.email,
        Status: d.status,
        Fee: d.consultationFee,
        Appointments: stats.get(d.id)?.total ?? 0,
      })),
    );
    if (ok) toast.success("Doctors exported to CSV");
    else toast.error("No doctors to export");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Doctors"
        description="Medical team directory, availability and workload."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={handleExport}>
              Export CSV
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, doctor: null })}>
              Add doctor
            </Button>
          </>
        }
      />

      <FilterBar>
        <SearchInput className="lg:w-80" value={query} onChange={setQuery} placeholder="Search by name, specialization or email" />
        <FilterSelect label="Filter by department" value={departmentId} onChange={setDepartmentId} className="lg:w-52">
          <option value="">All departments</option>
          {dir.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by availability" value={status} onChange={setStatus} className="lg:w-44">
          <option value="">All availability</option>
          {DOCTOR_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FilterSelect>
        {(query || departmentId || status) && (
          <Button
            variant="ghost"
            onClick={() => {
              setQuery("");
              setDepartmentId("");
              setStatus("");
            }}
          >
            Clear
          </Button>
        )}
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState icon={<Stethoscope className="size-6" />} title="No doctors found" description="Adjust the filters or add a new doctor to the directory." action={<Button onClick={() => setFormState({ open: true, doctor: null })}>Add doctor</Button>} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => {
            const s = stats.get(d.id);
            return (
              <article key={d.id} className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-card transition hover:border-primary/40">
                <div className="flex items-start gap-4">
                  <Avatar name={d.fullName} size="lg" />
                  <div className="min-w-0 flex-1">
                    <Link href={`/doctors/${d.id}`} className="block truncate text-base font-semibold text-fg hover:text-ink-primary">
                      {d.fullName}
                    </Link>
                    <p className="truncate text-sm text-muted">{d.specialization}</p>
                    <p className="mt-1 truncate text-xs text-ink-primary">{dir.departmentName(d.departmentId)}</p>
                  </div>
                  <div className="flex">
                    <IconButton label={`Edit ${d.fullName}`} onClick={() => setFormState({ open: true, doctor: d })}>
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton label={`Delete ${d.fullName}`} tone="danger" onClick={() => setToDelete(d)}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </div>

                <dl className="mt-5 grid grid-cols-3 gap-2 rounded-xl bg-elevated/60 p-3 text-center">
                  <div>
                    <dd className="text-lg font-semibold text-fg">{d.experience}</dd>
                    <dt className="text-[11px] text-muted">Yrs exp.</dt>
                  </div>
                  <div>
                    <dd className="text-lg font-semibold text-fg">{s?.patients ?? 0}</dd>
                    <dt className="text-[11px] text-muted">Patients</dt>
                  </div>
                  <div>
                    <dd className="text-lg font-semibold text-fg">{s?.upcoming ?? 0}</dd>
                    <dt className="text-[11px] text-muted">Upcoming</dt>
                  </div>
                </dl>

                <ul className="mt-4 space-y-1.5 text-xs text-muted">
                  <li className="flex items-center gap-2"><Phone className="size-3.5" />{d.phone}</li>
                  <li className="flex items-center gap-2 truncate"><Mail className="size-3.5 shrink-0" /><span className="truncate">{d.email}</span></li>
                  <li className="flex items-center gap-2"><Briefcase className="size-3.5" />{d.qualifications} · {formatCurrency(d.consultationFee, true)} / visit</li>
                </ul>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-4">
                  <StatusBadge status={d.status} />
                  <label className="flex items-center gap-2 text-xs text-muted">
                    <span className="sr-only">Set status</span>
                    <select
                      aria-label={`Change availability for ${d.fullName}`}
                      value={d.status}
                      onChange={(e) => {
                        setDoctorStatus(d.id, e.target.value as DoctorStatus);
                        toast.success(`${d.fullName} is now ${e.target.value}`);
                      }}
                      className="h-8 rounded-md border border-line bg-elevated px-2 text-xs text-fg outline-hidden focus:border-primary"
                    >
                      {DOCTOR_STATUSES.map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </select>
                  </label>
                  <Link href={`/doctors/${d.id}`} className="whitespace-nowrap text-xs font-medium text-ink-primary hover:underline">
                    Profile →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <DoctorFormModal open={formState.open} doctor={formState.doctor} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <ConfirmDialog
        open={!!toDelete}
        title="Remove doctor?"
        message={
          <>
            <strong className="text-fg">{toDelete?.fullName}</strong> will be removed from the directory and staff list. Their upcoming appointments will be cancelled and assigned patients will become unassigned.
          </>
        }
        confirmLabel="Remove doctor"
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
