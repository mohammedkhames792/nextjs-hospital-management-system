"use client";

import { BedDouble, Building2, Pencil, Phone, Plus, Stethoscope, Trash2, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/field";
import { Modal, ConfirmDialog } from "@/components/ui/modal";
import { Avatar, DetailItem, EmptyState, FilterBar, PageHeader, ProgressBar, SearchInput } from "@/components/ui/misc";
import { DEPARTMENT_STATUSES } from "@/constants/domain";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { percent } from "@/lib/utils";
import { deleteDepartment } from "@/services/hospital";
import { useAppointmentsStore, useBedsStore, useDepartmentsStore, useDoctorsStore, usePatientsStore } from "@/stores";
import type { Department } from "@/types";
import { DepartmentFormModal } from "./department-form";

export function DepartmentsView() {
  const departments = useDepartmentsStore((s) => s.items);
  const doctors = useDoctorsStore((s) => s.items);
  const patients = usePatientsStore((s) => s.items);
  const beds = useBedsStore((s) => s.items);
  const appointments = useAppointmentsStore((s) => s.items);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [formState, setFormState] = useState<{ open: boolean; department: Department | null }>({ open: false, department: null });
  const [toDelete, setToDelete] = useState<Department | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const deleteMutation = useSimulatedAction<string>({
    action: (id) => deleteDepartment(id),
    success: "Department deleted",
    onDone: () => setToDelete(null),
  });

  const metrics = useMemo(() => {
    const map = new Map<string, { doctors: number; patients: number; beds: number; occupied: number; appointments: number }>();
    for (const d of departments) {
      const deptBeds = beds.filter((b) => b.departmentId === d.id);
      map.set(d.id, {
        doctors: doctors.filter((x) => x.departmentId === d.id).length,
        patients: patients.filter((p) => p.departmentId === d.id).length,
        beds: deptBeds.length,
        occupied: deptBeds.filter((b) => b.status === "Occupied").length,
        appointments: appointments.filter((a) => a.departmentId === d.id).length,
      });
    }
    return map;
  }, [departments, doctors, patients, beds, appointments]);

  const filtered = departments.filter((d) => {
    const q = query.trim().toLowerCase();
    if (q && !`${d.name} ${d.code} ${d.description}`.toLowerCase().includes(q)) return false;
    return !status || d.status === status;
  });

  const detail = departments.find((d) => d.id === detailId) ?? null;
  const detailDoctors = detail ? doctors.filter((d) => d.departmentId === detail.id) : [];
  const detailMetrics = detail ? metrics.get(detail.id) : undefined;
  const head = detail ? doctors.find((d) => d.id === detail.headDoctorId) : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Departments"
        description="Organise clinical units, their teams and capacity."
        actions={
          <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, department: null })}>
            Add department
          </Button>
        }
      />

      <FilterBar>
        <SearchInput className="lg:w-80" value={query} onChange={setQuery} placeholder="Search departments" />
        <FilterSelect label="Filter by status" value={status} onChange={setStatus} className="lg:w-44">
          <option value="">All statuses</option>
          {DEPARTMENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FilterSelect>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState icon={<Building2 className="size-6" />} title="No departments found" description="Try another search or add a new department." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((d) => {
            const m = metrics.get(d.id);
            const occ = percent(m?.occupied ?? 0, m?.beds ?? 0);
            return (
              <article key={d.id} className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-card transition hover:border-primary/40">
                <div className="flex items-start justify-between gap-3">
                  <button type="button" onClick={() => setDetailId(d.id)} className="flex min-w-0 items-center gap-3 text-left">
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/25 to-accent/20 text-xs font-bold tracking-wide text-ink-primary">{d.code}</span>
                    <span className="min-w-0">
                      <span className="block truncate text-base font-semibold text-fg hover:text-ink-primary">{d.name}</span>
                      <span className="text-xs text-muted">Floor {d.floor}</span>
                    </span>
                  </button>
                  <div className="flex">
                    <IconButton label={`Edit ${d.name}`} onClick={() => setFormState({ open: true, department: d })}>
                      <Pencil className="size-4" />
                    </IconButton>
                    <IconButton label={`Delete ${d.name}`} tone="danger" onClick={() => setToDelete(d)}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </div>
                </div>
                <p className="mt-4 line-clamp-2 text-sm text-muted">{d.description}</p>
                <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-elevated/60 p-3 text-center">
                  <div>
                    <dd className="text-lg font-semibold text-fg">{m?.doctors ?? 0}</dd>
                    <dt className="text-[11px] text-muted">Doctors</dt>
                  </div>
                  <div>
                    <dd className="text-lg font-semibold text-fg">{m?.patients ?? 0}</dd>
                    <dt className="text-[11px] text-muted">Patients</dt>
                  </div>
                  <div>
                    <dd className="text-lg font-semibold text-fg">{m?.beds ?? 0}</dd>
                    <dt className="text-[11px] text-muted">Beds</dt>
                  </div>
                </dl>
                {(m?.beds ?? 0) > 0 && (
                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-xs text-muted">
                      <span>Bed occupancy</span>
                      <span className="font-medium text-fg">{occ}%</span>
                    </div>
                    <ProgressBar value={occ} tone={occ > 85 ? "danger" : occ > 60 ? "warning" : "success"} label={`${d.name} bed occupancy`} />
                  </div>
                )}
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  <StatusBadge status={d.status} />
                  <Button variant="ghost" size="sm" onClick={() => setDetailId(d.id)}>
                    View details
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={!!detail} onClose={() => setDetailId(null)} size="lg" title={detail?.name ?? "Department"} description={detail ? `${detail.code} · Floor ${detail.floor}` : undefined}>
        {detail && (
          <div className="space-y-6">
            <p className="text-sm leading-relaxed text-muted">{detail.description}</p>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <DetailItem label="Status"><StatusBadge status={detail.status} /></DetailItem>
              <DetailItem label="Head of department">{head ? head.fullName : "Not assigned"}</DetailItem>
              <DetailItem label="Phone"><span className="inline-flex items-center gap-2"><Phone className="size-4 text-muted" />{detail.phone}</span></DetailItem>
            </dl>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Doctors", value: detailMetrics?.doctors ?? 0, icon: Stethoscope },
                { label: "Patients", value: detailMetrics?.patients ?? 0, icon: Users },
                { label: "Beds", value: `${detailMetrics?.occupied ?? 0}/${detailMetrics?.beds ?? 0}`, icon: BedDouble },
                { label: "Appointments", value: detailMetrics?.appointments ?? 0, icon: Building2 },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-line bg-elevated/50 p-3">
                  <s.icon className="size-4 text-ink-primary" />
                  <p className="mt-2 text-xl font-semibold text-fg">{s.value}</p>
                  <p className="text-xs text-muted">{s.label}</p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="mb-3 text-sm font-semibold text-fg">Assigned doctors</h3>
              {detailDoctors.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">No doctors assigned to this department.</p>
              ) : (
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {detailDoctors.map((d) => (
                    <li key={d.id}>
                      <Link href={`/doctors/${d.id}`} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition hover:border-primary/50">
                        <Avatar name={d.fullName} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-fg">{d.fullName}</span>
                          <span className="block truncate text-xs text-muted">{d.specialization}</span>
                        </span>
                        <StatusBadge status={d.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>

      <DepartmentFormModal open={formState.open} department={formState.department} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete department?"
        message={
          <>
            <strong className="text-fg">{toDelete?.name}</strong> will be permanently removed. Departments that still have doctors, patients or beds cannot be deleted — reassign them first.
          </>
        }
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
