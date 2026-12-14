"use client";

import { BedDouble, DoorOpen, LogOut, Pencil, Plus, Trash2, UserPlus } from "lucide-react";
import { useMemo, useState } from "react";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { FilterSelect } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { EmptyState, FilterBar, PageHeader, ProgressBar, SearchInput, StatCard, Tabs } from "@/components/ui/misc";
import { BED_STATUSES, BED_TYPES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { cn, formatCurrency, formatDate, percent } from "@/lib/utils";
import { deleteBed, dischargeBed } from "@/services/hospital";
import { useBedsStore } from "@/stores";
import type { Bed, BedStatus } from "@/types";
import { AssignBedModal, BedFormModal, RoomFormModal } from "./bed-forms";

type Tab = "map" | "directory" | "rooms";

const STATUS_STYLE: Record<BedStatus, string> = {
  Available: "border-success/40 bg-success/10 text-ink-success",
  Occupied: "border-primary/40 bg-primary/10 text-ink-primary",
  Reserved: "border-warning/40 bg-warning/10 text-ink-warning",
  Maintenance: "border-slate-500/40 bg-slate-500/10 text-muted",
};

export function BedsView() {
  const beds = useBedsStore((s) => s.items);
  const dir = useDirectory();
  const [tab, setTab] = useState<Tab>("map");
  const [query, setQuery] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [formState, setFormState] = useState<{ open: boolean; bed: Bed | null }>({ open: false, bed: null });
  const [roomOpen, setRoomOpen] = useState(false);
  const [assignBed, setAssignBed] = useState<Bed | null>(null);
  const [toDischarge, setToDischarge] = useState<Bed | null>(null);
  const [toDelete, setToDelete] = useState<Bed | null>(null);

  const dischargeMutation = useSimulatedAction<string>({ action: (id) => dischargeBed(id), success: "Patient discharged and bed released", onDone: () => setToDischarge(null) });
  const deleteMutation = useSimulatedAction<string>({ action: (id) => deleteBed(id), success: "Bed removed", onDone: () => setToDelete(null) });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return beds.filter((b) => {
      if (q && !`${b.id} ${b.roomNumber} ${b.label} ${b.patientId ? dir.patientName(b.patientId) : ""}`.toLowerCase().includes(q)) return false;
      if (departmentId && b.departmentId !== departmentId) return false;
      if (status && b.status !== status) return false;
      if (type && b.type !== type) return false;
      return true;
    });
  }, [beds, query, departmentId, status, type, dir]);

  const counts = useMemo(() => {
    const c: Record<BedStatus, number> = { Available: 0, Occupied: 0, Reserved: 0, Maintenance: 0 };
    beds.forEach((b) => (c[b.status] += 1));
    return c;
  }, [beds]);
  const occupancy = percent(counts.Occupied, beds.length - counts.Maintenance);

  const byDepartment = useMemo(
    () =>
      dir.departments
        .map((d) => {
          const list = beds.filter((b) => b.departmentId === d.id);
          return { id: d.id, name: d.name, total: list.length, occupied: list.filter((b) => b.status === "Occupied").length };
        })
        .filter((d) => d.total > 0),
    [dir.departments, beds],
  );

  const rooms = useMemo(() => {
    const map = new Map<string, Bed[]>();
    filtered.forEach((b) => map.set(b.roomNumber, [...(map.get(b.roomNumber) ?? []), b]));
    return Array.from(map.entries())
      .map(([room, list]) => [room, [...list].sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }))] as const)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }));
  }, [filtered]);

  const bedActions = (b: Bed) => (
    <div className="flex items-center justify-end gap-0.5">
      {b.status === "Occupied" ? (
        <IconButton label={`Discharge patient from ${b.roomNumber} ${b.label}`} onClick={() => setToDischarge(b)}>
          <LogOut className="size-4" />
        </IconButton>
      ) : (
        <IconButton label={`Assign patient to ${b.roomNumber} ${b.label}`} disabled={b.status === "Maintenance"} onClick={() => setAssignBed(b)}>
          <UserPlus className="size-4" />
        </IconButton>
      )}
      <IconButton label={`Edit bed ${b.roomNumber} ${b.label}`} onClick={() => setFormState({ open: true, bed: b })}>
        <Pencil className="size-4" />
      </IconButton>
      <IconButton label={`Delete bed ${b.roomNumber} ${b.label}`} tone="danger" onClick={() => setToDelete(b)}>
        <Trash2 className="size-4" />
      </IconButton>
    </div>
  );

  const columns: Column<Bed>[] = [
    { id: "bed", header: "Bed", sortValue: (b) => `${b.roomNumber}${b.label}`, cell: (b) => <div><p className="font-medium text-fg">Room {b.roomNumber} · {b.label}</p><p className="text-xs text-muted">{b.id} · Floor {b.floor}</p></div> },
    { id: "dept", header: "Department", sortValue: (b) => dir.departmentName(b.departmentId), hideBelow: "md", cell: (b) => <span className="text-muted">{dir.departmentName(b.departmentId)}</span> },
    { id: "type", header: "Type", sortValue: (b) => b.type, hideBelow: "lg", cell: (b) => <span className="text-muted">{b.type}</span> },
    { id: "rate", header: "Daily rate", sortValue: (b) => b.dailyRate, hideBelow: "lg", cell: (b) => <span className="text-muted">{formatCurrency(b.dailyRate)}</span> },
    { id: "patient", header: "Patient", hideBelow: "sm", cell: (b) => (b.patientId ? <span className="text-fg">{dir.patientName(b.patientId)}</span> : <span className="text-muted">—</span>) },
    { id: "status", header: "Status", sortValue: (b) => b.status, cell: (b) => <StatusBadge status={b.status} /> },
    { id: "actions", sticky: true, header: "Actions", align: "right", cell: bedActions },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Beds & Rooms"
        description="Live occupancy, patient assignment and room configuration."
        actions={
          <>
            <Button variant="secondary" icon={<DoorOpen className="size-4" />} onClick={() => setRoomOpen(true)}>
              Add room
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, bed: null })}>
              Add bed
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total beds" value={beds.length} icon={<BedDouble className="size-5" />} />
        <StatCard label="Available" value={counts.Available} icon={<BedDouble className="size-5" />} tone="success" />
        <StatCard label="Occupied" value={counts.Occupied} icon={<BedDouble className="size-5" />} tone="secondary" hint={`${occupancy}% occupancy`} />
        <StatCard label="Reserved" value={counts.Reserved} icon={<BedDouble className="size-5" />} tone="warning" />
        <StatCard label="Maintenance" value={counts.Maintenance} icon={<BedDouble className="size-5" />} tone="danger" />
      </div>

      <Card>
        <CardHeader title="Occupancy by department" description="Percentage of beds currently occupied" />
        <div className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
          {byDepartment.map((d) => {
            const pct = percent(d.occupied, d.total);
            return (
              <div key={d.id}>
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-muted">{d.name}</span>
                  <span className="font-medium text-fg">{d.occupied}/{d.total} · {pct}%</span>
                </div>
                <ProgressBar value={pct} tone={pct > 85 ? "danger" : pct > 60 ? "warning" : "success"} label={`${d.name} bed occupancy`} />
              </div>
            );
          })}
        </div>
      </Card>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "map", label: "Occupancy map" },
          { id: "directory", label: "Bed directory", count: filtered.length },
          { id: "rooms", label: "Rooms", count: rooms.length },
        ]}
      />

      <FilterBar>
        <SearchInput className="lg:w-72" value={query} onChange={setQuery} placeholder="Search room, bed or patient" />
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
          {BED_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by bed type" value={type} onChange={setType} className="lg:w-40">
          <option value="">All types</option>
          {BED_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </FilterSelect>
      </FilterBar>

      {filtered.length === 0 && (
        <EmptyState icon={<BedDouble className="size-6" />} title="No beds match your filters" description="Clear the filters or add a new bed." action={<Button onClick={() => setFormState({ open: true, bed: null })}>Add bed</Button>} />
      )}

      {filtered.length > 0 && tab === "map" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((b) => (
            <article key={b.id} className={cn("flex flex-col rounded-2xl border p-4 transition", STATUS_STYLE[b.status])}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-card/60">
                    <BedDouble className="size-6" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-fg">Room {b.roomNumber} · {b.label}</p>
                    <p className="text-xs opacity-80">{b.type} · Floor {b.floor}</p>
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="mt-3 min-h-10 text-xs">
                <p className="text-muted">{dir.departmentName(b.departmentId)}</p>
                {b.patientId ? (
                  <p className="mt-1 text-sm font-medium text-fg">
                    {dir.patientName(b.patientId)} <span className="text-xs font-normal text-muted">· since {formatDate(b.assignedAt)}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-muted">{formatCurrency(b.dailyRate)} / day</p>
                )}
              </div>
              <div className="mt-3 border-t border-line/60 pt-2">{bedActions(b)}</div>
            </article>
          ))}
        </div>
      )}

      {filtered.length > 0 && tab === "directory" && <DataTable caption="Bed directory" data={filtered} columns={columns} rowKey={(b) => b.id} defaultSort={{ id: "bed", dir: "asc" }} />}

      {filtered.length > 0 && tab === "rooms" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rooms.map(([room, list]) => (
            <Card key={room} className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-fg">Room {room}</h3>
                  <p className="text-xs text-muted">{dir.departmentName(list[0].departmentId)} · {list[0].type} · Floor {list[0].floor}</p>
                </div>
                <span className="rounded-full bg-elevated px-2.5 py-1 text-xs text-muted">{list.filter((b) => b.status === "Occupied").length}/{list.length} occupied</span>
              </div>
              <ul className="mt-4 space-y-2">
                {list.map((b) => (
                  <li key={b.id} className="flex items-center gap-3 rounded-xl border border-line bg-elevated/40 px-3 py-2">
                    <BedDouble className={cn("size-4 shrink-0", STATUS_STYLE[b.status].split(" ").pop())} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-fg">{b.label} {b.patientId && <span className="text-muted">· {dir.patientName(b.patientId)}</span>}</p>
                    </div>
                    <StatusBadge status={b.status} />
                    {bedActions(b)}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}

      <BedFormModal open={formState.open} bed={formState.bed} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <RoomFormModal open={roomOpen} onClose={() => setRoomOpen(false)} />
      <AssignBedModal bed={assignBed} onClose={() => setAssignBed(null)} />
      <ConfirmDialog
        open={!!toDischarge}
        title="Discharge patient?"
        message={<><strong className="text-fg">{toDischarge?.patientId ? dir.patientName(toDischarge.patientId) : "The patient"}</strong> will be marked as discharged and Room {toDischarge?.roomNumber} {toDischarge?.label} will become available.</>}
        confirmLabel="Discharge"
        loading={dischargeMutation.isPending}
        onConfirm={() => toDischarge && dischargeMutation.mutate(toDischarge.id)}
        onClose={() => setToDischarge(null)}
      />
      <ConfirmDialog
        open={!!toDelete}
        title="Remove bed?"
        message={<>Bed <strong className="text-fg">Room {toDelete?.roomNumber} · {toDelete?.label}</strong> will be removed from the hospital inventory. Occupied beds cannot be removed.</>}
        confirmLabel="Remove bed"
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
