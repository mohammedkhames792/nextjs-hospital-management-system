"use client";

import { Download, Eye, Filter, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/ui/data-table";
import { FilterSelect } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { Avatar, EmptyState, FilterBar, PageHeader, SearchInput, StatCard } from "@/components/ui/misc";
import { BLOOD_GROUPS, GENDERS, PATIENT_STATUSES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { exportCsv } from "@/lib/csv";
import { calcAge, formatDate } from "@/lib/utils";
import { deletePatient } from "@/services/hospital";
import { usePatientsStore } from "@/stores";
import type { Patient } from "@/types";
import { PatientFormModal } from "./patient-form";

export function PatientsView() {
  const router = useRouter();
  const patients = usePatientsStore((s) => s.items);
  const dir = useDirectory();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [gender, setGender] = useState("");
  const [blood, setBlood] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [formState, setFormState] = useState<{ open: boolean; patient: Patient | null }>({ open: false, patient: null });
  const [toDelete, setToDelete] = useState<Patient | null>(null);

  const deleteMutation = useSimulatedAction<string>({
    action: (id) => deletePatient(id),
    success: "Patient and related records deleted",
    onDone: () => setToDelete(null),
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      if (q && !`${p.fullName} ${p.id} ${p.phone} ${p.email}`.toLowerCase().includes(q)) return false;
      if (status && p.status !== status) return false;
      if (departmentId && p.departmentId !== departmentId) return false;
      if (doctorId && p.doctorId !== doctorId) return false;
      if (gender && p.gender !== gender) return false;
      if (blood && p.bloodGroup !== blood) return false;
      return true;
    });
  }, [patients, query, status, departmentId, doctorId, gender, blood]);

  const activeFilters = [status, departmentId, doctorId, gender, blood].filter(Boolean).length;
  const clearFilters = () => {
    setQuery("");
    setStatus("");
    setDepartmentId("");
    setDoctorId("");
    setGender("");
    setBlood("");
  };

  const handleExport = () => {
    const ok = exportCsv(
      "patients",
      filtered.map((p) => ({
        ID: p.id,
        Name: p.fullName,
        Age: calcAge(p.dob),
        DOB: p.dob,
        Gender: p.gender,
        Phone: p.phone,
        Email: p.email,
        BloodGroup: p.bloodGroup,
        Doctor: dir.doctorName(p.doctorId),
        Department: dir.departmentName(p.departmentId),
        Admitted: p.admissionDate,
        Status: p.status,
      })),
    );
    if (ok) toast.success(`Exported ${filtered.length} patients to CSV`);
    else toast.error("There are no patients to export");
  };

  const columns: Column<Patient>[] = [
    {
      id: "name",
      header: "Patient",
      sortValue: (p) => p.fullName,
      cell: (p) => (
        <div className="flex items-center gap-3">
          <Avatar name={p.fullName} />
          <div className="min-w-0">
            <p className="truncate font-medium text-fg">{p.fullName}</p>
            <p className="text-xs text-muted">{p.id}</p>
          </div>
        </div>
      ),
    },
    { id: "age", header: "Age / Sex", sortValue: (p) => calcAge(p.dob), hideBelow: "sm", cell: (p) => <span className="whitespace-nowrap text-muted">{calcAge(p.dob)} · {p.gender}</span> },
    { id: "blood", header: "Blood", hideBelow: "2xl", cell: (p) => <span className="font-medium text-fg">{p.bloodGroup}</span> },
    { id: "phone", header: "Phone", hideBelow: "2xl", cell: (p) => <span className="whitespace-nowrap text-muted">{p.phone}</span> },
    { id: "doctor", header: "Doctor", sortValue: (p) => dir.doctorName(p.doctorId), hideBelow: "md", cell: (p) => <span className="text-muted">{dir.doctorName(p.doctorId)}</span> },
    { id: "dept", header: "Department", sortValue: (p) => dir.departmentName(p.departmentId), hideBelow: "lg", cell: (p) => <span className="text-muted">{dir.departmentName(p.departmentId)}</span> },
    { id: "admitted", header: "Admitted", sortValue: (p) => p.admissionDate, hideBelow: "md", cell: (p) => <span className="whitespace-nowrap text-muted">{formatDate(p.admissionDate)}</span> },
    { id: "status", header: "Status", sortValue: (p) => p.status, cell: (p) => <StatusBadge status={p.status} /> },
    {
      id: "actions",
      sticky: true,
      header: "Actions",
      align: "right",
      cell: (p) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <IconButton label={`View ${p.fullName}`} onClick={() => router.push(`/patients/${p.id}`)}>
            <Eye className="size-4" />
          </IconButton>
          <IconButton label={`Edit ${p.fullName}`} onClick={() => setFormState({ open: true, patient: p })}>
            <Pencil className="size-4" />
          </IconButton>
          <IconButton label={`Delete ${p.fullName}`} tone="danger" onClick={() => setToDelete(p)}>
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      ),
    },
  ];

  const critical = patients.filter((p) => p.status === "Critical").length;
  const admitted = patients.filter((p) => ["Admitted", "Under Observation", "Critical"].includes(p.status)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Patients"
        description="Manage patient registrations, assignments and clinical profiles."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={handleExport}>
              Export CSV
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, patient: null })}>
              Add patient
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total patients" value={patients.length} icon={<Users className="size-5" />} />
        <StatCard label="Currently admitted" value={admitted} icon={<Users className="size-5" />} tone="accent" />
        <StatCard label="Critical" value={critical} icon={<Users className="size-5" />} tone="danger" />
        <StatCard label="Outpatients" value={patients.filter((p) => p.status === "Outpatient").length} icon={<Users className="size-5" />} tone="success" />
      </div>

      <div className="space-y-3">
        <FilterBar>
          <SearchInput className="lg:w-80" value={query} onChange={setQuery} placeholder="Search by name, ID, phone or email" />
          <FilterSelect label="Filter by status" value={status} onChange={setStatus} className="lg:w-44">
            <option value="">All statuses</option>
            {PATIENT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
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
          <Button variant="secondary" icon={<Filter className="size-4" />} onClick={() => setAdvanced((a) => !a)} aria-expanded={advanced}>
            Advanced{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </Button>
          {(activeFilters > 0 || query) && (
            <Button variant="ghost" onClick={clearFilters}>
              Clear all
            </Button>
          )}
        </FilterBar>
        {advanced && (
          <FilterBar>
            <FilterSelect label="Filter by doctor" value={doctorId} onChange={setDoctorId} className="lg:w-60">
              <option value="">All doctors</option>
              {dir.doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fullName}
                </option>
              ))}
            </FilterSelect>
            <FilterSelect label="Filter by gender" value={gender} onChange={setGender} className="lg:w-40">
              <option value="">Any gender</option>
              {GENDERS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </FilterSelect>
            <FilterSelect label="Filter by blood group" value={blood} onChange={setBlood} className="lg:w-40">
              <option value="">Any blood group</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </FilterSelect>
          </FilterBar>
        )}
      </div>

      <DataTable
        caption="Patient directory"
        data={filtered}
        columns={columns}
        rowKey={(p) => p.id}
        onRowClick={(p) => router.push(`/patients/${p.id}`)}
        defaultSort={{ id: "admitted", dir: "desc" }}
        empty={
          <EmptyState
            icon={<Users className="size-6" />}
            title={patients.length === 0 ? "No patients registered" : "No patients match your filters"}
            description={patients.length === 0 ? "Register your first patient to get started." : "Try adjusting your search or clearing the filters."}
            action={
              patients.length === 0 ? (
                <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, patient: null })}>
                  Add patient
                </Button>
              ) : (
                <Button variant="secondary" onClick={clearFilters}>
                  Clear filters
                </Button>
              )
            }
          />
        }
      />

      <PatientFormModal open={formState.open} patient={formState.patient} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete patient?"
        message={
          <>
            <strong className="text-fg">{toDelete?.fullName}</strong> ({toDelete?.id}) will be permanently removed together with their appointments, medical records and invoices. Any assigned bed will be released.
          </>
        }
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
