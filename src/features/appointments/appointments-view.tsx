"use client";

import { Ban, CalendarCheck, CalendarDays, CheckCircle2, Download, Eye, List, Pencil, Plus, Trash2, UserX } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { FilterSelect } from "@/components/ui/field";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { DetailItem, EmptyState, FilterBar, PageHeader, SearchInput, StatCard, Tabs } from "@/components/ui/misc";
import { APPOINTMENT_STATUSES, APPOINTMENT_TYPES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { exportCsv } from "@/lib/csv";
import { formatDate, formatTime, todayStr } from "@/lib/utils";
import { deleteAppointment, setAppointmentStatus } from "@/services/hospital";
import { useAppointmentsStore } from "@/stores";
import type { Appointment, AppointmentStatus } from "@/types";
import { AppointmentCalendar } from "./appointment-calendar";
import { AppointmentFormModal } from "./appointment-form";

type Mode = "list" | "calendar";

export function AppointmentsView() {
  const appointments = useAppointmentsStore((s) => s.items);
  const dir = useDirectory();
  const [mode, setMode] = useState<Mode>("list");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [type, setType] = useState("");
  const [when, setWhen] = useState("");
  const [formState, setFormState] = useState<{ open: boolean; appointment: Appointment | null; date?: string }>({ open: false, appointment: null });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Appointment | null>(null);
  const [toCancel, setToCancel] = useState<Appointment | null>(null);

  const deleteMutation = useSimulatedAction<string>({ action: (id) => deleteAppointment(id), success: "Appointment deleted", onDone: () => { setToDelete(null); setDetailId(null); } });
  const statusMutation = useSimulatedAction<{ id: string; status: AppointmentStatus }>({
    action: ({ id, status: s }) => setAppointmentStatus(id, s),
    success: (_, { status: s }) => `Appointment marked as ${s}`,
    latency: 250,
    onDone: () => setToCancel(null),
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const today = todayStr();
    return appointments.filter((a) => {
      if (q && !`${a.id} ${a.reason} ${dir.patientName(a.patientId)} ${dir.doctorName(a.doctorId)}`.toLowerCase().includes(q)) return false;
      if (status && a.status !== status) return false;
      if (doctorId && a.doctorId !== doctorId) return false;
      if (departmentId && a.departmentId !== departmentId) return false;
      if (type && a.type !== type) return false;
      if (when === "today" && a.date !== today) return false;
      if (when === "upcoming" && a.date < today) return false;
      if (when === "past" && a.date >= today) return false;
      return true;
    });
  }, [appointments, query, status, doctorId, departmentId, type, when, dir]);

  const today = todayStr();
  const detail = appointments.find((a) => a.id === detailId) ?? null;
  const filtersActive = !!(query || status || doctorId || departmentId || type || when);
  const clear = () => {
    setQuery("");
    setStatus("");
    setDoctorId("");
    setDepartmentId("");
    setType("");
    setWhen("");
  };

  const changeStatus = (a: Appointment, s: AppointmentStatus) => statusMutation.mutate({ id: a.id, status: s });

  const handleExport = () => {
    const ok = exportCsv(
      "appointments",
      filtered.map((a) => ({
        ID: a.id,
        Patient: dir.patientName(a.patientId),
        Doctor: dir.doctorName(a.doctorId),
        Department: dir.departmentName(a.departmentId),
        Date: a.date,
        Time: a.time,
        Type: a.type,
        Reason: a.reason,
        Status: a.status,
      })),
    );
    if (ok) toast.success("Appointments exported to CSV");
    else toast.error("No appointments to export");
  };

  const columns: Column<Appointment>[] = [
    { id: "id", header: "ID", sortValue: (a) => a.id, hideBelow: "lg", cell: (a) => <span className="font-mono text-xs text-muted">{a.id}</span> },
    {
      id: "patient",
      header: "Patient",
      sortValue: (a) => dir.patientName(a.patientId),
      cell: (a) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-fg">{dir.patientName(a.patientId)}</p>
          <p className="truncate text-xs text-muted">{a.reason}</p>
        </div>
      ),
    },
    {
      id: "doctor",
      header: "Doctor",
      sortValue: (a) => dir.doctorName(a.doctorId),
      hideBelow: "md",
      cell: (a) => (
        <div>
          <p className="text-muted">{dir.doctorName(a.doctorId)}</p>
          <p className="text-xs text-muted/70">{dir.departmentName(a.departmentId)}</p>
        </div>
      ),
    },
    {
      id: "when",
      header: "Date & time",
      sortValue: (a) => `${a.date} ${a.time}`,
      cell: (a) => (
        <div className="whitespace-nowrap">
          <p className="text-fg">{formatDate(a.date)}</p>
          <p className="text-xs text-muted">{formatTime(a.time)}</p>
        </div>
      ),
    },
    { id: "type", header: "Type", sortValue: (a) => a.type, hideBelow: "lg", cell: (a) => <span className="text-muted">{a.type}</span> },
    { id: "status", header: "Status", sortValue: (a) => a.status, cell: (a) => <StatusBadge status={a.status} /> },
    {
      id: "actions",
      sticky: true,
      header: "Actions",
      align: "right",
      cell: (a) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <IconButton label={`View appointment ${a.id}`} onClick={() => setDetailId(a.id)}>
            <Eye className="size-4" />
          </IconButton>
          <IconButton label={`Edit appointment ${a.id}`} onClick={() => setFormState({ open: true, appointment: a })}>
            <Pencil className="size-4" />
          </IconButton>
          <IconButton label={`Cancel appointment ${a.id}`} disabled={a.status === "Cancelled" || a.status === "Completed"} onClick={() => setToCancel(a)}>
            <Ban className="size-4" />
          </IconButton>
          <IconButton label={`Delete appointment ${a.id}`} tone="danger" onClick={() => setToDelete(a)}>
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      ),
    },
  ];

  const openCreate = (date?: string) => setFormState({ open: true, appointment: null, date });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Appointments"
        description="Schedule visits, manage statuses and avoid double-bookings."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={handleExport}>
              Export CSV
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => openCreate()}>
              New appointment
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Today" value={appointments.filter((a) => a.date === today).length} icon={<CalendarDays className="size-5" />} />
        <StatCard label="Upcoming" value={appointments.filter((a) => a.date >= today && (a.status === "Scheduled" || a.status === "Confirmed")).length} icon={<CalendarCheck className="size-5" />} tone="accent" />
        <StatCard label="Completed" value={appointments.filter((a) => a.status === "Completed").length} icon={<CheckCircle2 className="size-5" />} tone="success" />
        <StatCard label="Cancelled / No-show" value={appointments.filter((a) => a.status === "Cancelled" || a.status === "No Show").length} icon={<UserX className="size-5" />} tone="warning" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={mode}
          onChange={setMode}
          tabs={[
            { id: "list", label: "List view" },
            { id: "calendar", label: "Calendar view" },
          ]}
        />
        <p className="flex items-center gap-2 text-xs text-muted">
          {mode === "list" ? <List className="size-4" /> : <CalendarDays className="size-4" />} {filtered.length} of {appointments.length} appointments
        </p>
      </div>

      <FilterBar>
        <SearchInput className="lg:w-72" value={query} onChange={setQuery} placeholder="Search patient, doctor, ID or reason" />
        <FilterSelect label="Filter by status" value={status} onChange={setStatus} className="lg:w-40">
          <option value="">All statuses</option>
          {APPOINTMENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by doctor" value={doctorId} onChange={setDoctorId} className="lg:w-52">
          <option value="">All doctors</option>
          {dir.doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by department" value={departmentId} onChange={setDepartmentId} className="lg:w-48">
          <option value="">All departments</option>
          {dir.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by type" value={type} onChange={setType} className="lg:w-40">
          <option value="">All types</option>
          {APPOINTMENT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by time" value={when} onChange={setWhen} className="lg:w-36">
          <option value="">Any date</option>
          <option value="today">Today</option>
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
        </FilterSelect>
        {filtersActive && (
          <Button variant="ghost" onClick={clear}>
            Clear
          </Button>
        )}
      </FilterBar>

      {mode === "list" ? (
        <DataTable
          caption="Appointments"
          data={filtered}
          columns={columns}
          rowKey={(a) => a.id}
          onRowClick={(a) => setDetailId(a.id)}
          defaultSort={{ id: "when", dir: "desc" }}
          empty={<EmptyState icon={<CalendarDays className="size-6" />} title="No appointments found" description="Try changing your filters or schedule a new appointment." action={<Button onClick={() => openCreate()}>New appointment</Button>} />}
        />
      ) : (
        <AppointmentCalendar appointments={filtered} onSelect={(a) => setDetailId(a.id)} onCreate={openCreate} />
      )}

      <Modal
        open={!!detail}
        onClose={() => setDetailId(null)}
        title={detail ? `Appointment ${detail.id}` : "Appointment"}
        description={detail ? `${formatDate(detail.date, "EEEE, MMM d, yyyy")} at ${formatTime(detail.time)}` : undefined}
        footer={
          detail && (
            <>
              <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => { setFormState({ open: true, appointment: detail }); setDetailId(null); }}>
                Edit
              </Button>
              <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => setToDelete(detail)}>
                Delete
              </Button>
            </>
          )
        }
      >
        {detail && (
          <div className="space-y-6">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <DetailItem label="Patient">{dir.patientName(detail.patientId)}</DetailItem>
              <DetailItem label="Doctor">{dir.doctorName(detail.doctorId)}</DetailItem>
              <DetailItem label="Department">{dir.departmentName(detail.departmentId)}</DetailItem>
              <DetailItem label="Appointment type">{detail.type}</DetailItem>
              <DetailItem label="Status"><StatusBadge status={detail.status} /></DetailItem>
              <DetailItem label="Booked on">{formatDate(detail.createdAt)}</DetailItem>
              <div className="sm:col-span-2"><DetailItem label="Reason for visit">{detail.reason}</DetailItem></div>
            </dl>
            <div>
              <p className="mb-2 text-xs font-medium text-muted">Update status</p>
              <div className="flex flex-wrap gap-2">
                {APPOINTMENT_STATUSES.map((s) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={detail.status === s ? "primary" : "secondary"}
                    disabled={detail.status === s || statusMutation.isPending}
                    onClick={() => changeStatus(detail, s)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <AppointmentFormModal
        open={formState.open}
        appointment={formState.appointment}
        defaults={formState.date ? { date: formState.date } : undefined}
        onClose={() => setFormState((s) => ({ ...s, open: false }))}
      />
      <ConfirmDialog
        open={!!toCancel}
        title="Cancel appointment?"
        message={<>Appointment <strong className="text-fg">{toCancel?.id}</strong> for {toCancel ? dir.patientName(toCancel.patientId) : ""} will be marked as cancelled and the time slot released.</>}
        confirmLabel="Cancel appointment"
        loading={statusMutation.isPending}
        onConfirm={() => toCancel && changeStatus(toCancel, "Cancelled")}
        onClose={() => setToCancel(null)}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete appointment?"
        message={<>Appointment <strong className="text-fg">{toDelete?.id}</strong> will be permanently deleted. This cannot be undone.</>}
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
