"use client";

import { Download, Mail, Pencil, Phone, Plus, Trash2, UserCog } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { FilterSelect } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { Avatar, EmptyState, FilterBar, PageHeader, SearchInput, StatCard } from "@/components/ui/misc";
import { EMPLOYMENT_STATUSES, SHIFTS, STAFF_ROLES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { exportCsv } from "@/lib/csv";
import { formatDate } from "@/lib/utils";
import { deleteStaff } from "@/services/hospital";
import { useStaffStore } from "@/stores";
import type { StaffMember } from "@/types";
import { StaffFormModal } from "./staff-form";

export function StaffView() {
  const staff = useStaffStore((s) => s.items);
  const dir = useDirectory();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("");
  const [shift, setShift] = useState("");
  const [formState, setFormState] = useState<{ open: boolean; member: StaffMember | null }>({ open: false, member: null });
  const [toDelete, setToDelete] = useState<StaffMember | null>(null);

  const deleteMutation = useSimulatedAction<string>({ action: (id) => deleteStaff(id), success: "Staff member removed", onDone: () => setToDelete(null) });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staff.filter((s) => {
      if (q && !`${s.fullName} ${s.id} ${s.jobTitle} ${s.email}`.toLowerCase().includes(q)) return false;
      if (role && s.role !== role) return false;
      if (departmentId && s.departmentId !== departmentId) return false;
      if (status && s.status !== status) return false;
      if (shift && s.shift !== shift) return false;
      return true;
    });
  }, [staff, query, role, departmentId, status, shift]);

  const handleExport = () => {
    const ok = exportCsv(
      "staff",
      filtered.map((s) => ({ ID: s.id, Name: s.fullName, Role: s.role, JobTitle: s.jobTitle, Department: dir.departmentName(s.departmentId), Shift: s.shift, Status: s.status, Phone: s.phone, Email: s.email, HireDate: s.hireDate })),
    );
    if (ok) toast.success("Staff exported to CSV");
    else toast.error("No staff to export");
  };

  const columns: Column<StaffMember>[] = [
    {
      id: "name",
      header: "Staff member",
      sortValue: (s) => s.fullName,
      cell: (s) => (
        <div className="flex items-center gap-3">
          <Avatar name={s.fullName} />
          <div className="min-w-0">
            <p className="truncate font-medium text-fg">{s.fullName}</p>
            <p className="truncate text-xs text-muted">{s.jobTitle}</p>
          </div>
        </div>
      ),
    },
    { id: "role", header: "Role", sortValue: (s) => s.role, hideBelow: "sm", cell: (s) => <span className="text-muted">{s.role}</span> },
    { id: "dept", header: "Department", sortValue: (s) => dir.departmentName(s.departmentId), hideBelow: "md", cell: (s) => <span className="text-muted">{dir.departmentName(s.departmentId)}</span> },
    { id: "shift", header: "Shift", sortValue: (s) => s.shift, hideBelow: "lg", cell: (s) => <span className="text-muted">{s.shift}</span> },
    {
      id: "contact",
      header: "Contact",
      hideBelow: "2xl",
      cell: (s) => (
        <div className="space-y-0.5 text-xs text-muted">
          <p className="flex items-center gap-1.5"><Phone className="size-3" />{s.phone}</p>
          <p className="flex items-center gap-1.5"><Mail className="size-3" />{s.email}</p>
        </div>
      ),
    },
    { id: "hired", header: "Hired", sortValue: (s) => s.hireDate, hideBelow: "lg", cell: (s) => <span className="whitespace-nowrap text-muted">{formatDate(s.hireDate)}</span> },
    { id: "status", header: "Status", sortValue: (s) => s.status, cell: (s) => <StatusBadge status={s.status} /> },
    {
      id: "actions",
      sticky: true,
      header: "Actions",
      align: "right",
      cell: (s) => (
        <div className="flex justify-end">
          <IconButton label={`Edit ${s.fullName}`} onClick={() => setFormState({ open: true, member: s })}>
            <Pencil className="size-4" />
          </IconButton>
          <IconButton
            label={s.doctorId ? `${s.fullName} is managed in the Doctors module` : `Remove ${s.fullName}`}
            tone="danger"
            disabled={!!s.doctorId}
            onClick={() => setToDelete(s)}
          >
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      ),
    },
  ];

  const roleCount = (r: string) => staff.filter((s) => s.role === r).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Staff"
        description="Doctors, nurses, technicians and administrative team."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={handleExport}>
              Export CSV
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, member: null })}>
              Add staff
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {STAFF_ROLES.map((r, i) => (
          <StatCard key={r} index={i} label={`${r}s`} value={roleCount(r)} icon={<UserCog className="size-5" />} tone={(["primary", "accent", "success", "warning", "secondary", "danger"] as const)[i]} />
        ))}
      </div>

      <FilterBar>
        <SearchInput className="lg:w-72" value={query} onChange={setQuery} placeholder="Search name, title, email or ID" />
        <FilterSelect label="Filter by role" value={role} onChange={setRole} className="lg:w-40">
          <option value="">All roles</option>
          {STAFF_ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by department" value={departmentId} onChange={setDepartmentId} className="lg:w-52">
          <option value="">All departments</option>
          {dir.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by employment status" value={status} onChange={setStatus} className="lg:w-44">
          <option value="">All statuses</option>
          {EMPLOYMENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by shift" value={shift} onChange={setShift} className="lg:w-36">
          <option value="">All shifts</option>
          {SHIFTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </FilterSelect>
      </FilterBar>

      <DataTable
        caption="Staff directory"
        data={filtered}
        columns={columns}
        rowKey={(s) => s.id}
        defaultSort={{ id: "name", dir: "asc" }}
        empty={<EmptyState icon={<UserCog className="size-6" />} title="No staff found" description="Adjust the filters or add a new staff member." action={<Button onClick={() => setFormState({ open: true, member: null })}>Add staff</Button>} />}
      />

      <StaffFormModal open={formState.open} member={formState.member} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <ConfirmDialog
        open={!!toDelete}
        title="Remove staff member?"
        message={<><strong className="text-fg">{toDelete?.fullName}</strong> will be removed from the staff directory. Doctors must be removed from the Doctors module.</>}
        confirmLabel="Remove"
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
