"use client";

import { Download, FileText, FlaskConical, Pencil, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { FilterSelect } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { EmptyState, FilterBar, Notice, PageHeader, SearchInput, StatCard, Tabs } from "@/components/ui/misc";
import { RECORD_TYPES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { exportCsv } from "@/lib/csv";
import { formatDate } from "@/lib/utils";
import { deleteRecord } from "@/services/hospital";
import { useRecordsStore } from "@/stores";
import type { MedicalRecord } from "@/types";
import { RecordFormModal } from "./record-form";
import { RecordItem } from "./record-item";

const PAGE = 10;

export function RecordsView() {
  const records = useRecordsStore((s) => s.items);
  const dir = useDirectory();
  const [type, setType] = useState<"All" | (typeof RECORD_TYPES)[number]>("All");
  const [query, setQuery] = useState("");
  const [patientId, setPatientId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [visible, setVisible] = useState(PAGE);
  const [formState, setFormState] = useState<{ open: boolean; record: MedicalRecord | null }>({ open: false, record: null });
  const [toDelete, setToDelete] = useState<MedicalRecord | null>(null);

  const deleteMutation = useSimulatedAction<string>({ action: (id) => deleteRecord(id), success: "Record deleted", onDone: () => setToDelete(null) });

  const base = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records
      .filter((r) => {
        if (patientId && r.patientId !== patientId) return false;
        if (doctorId && r.doctorId !== doctorId) return false;
        if (q && !`${r.title} ${r.description} ${r.id} ${dir.patientName(r.patientId)}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [records, query, patientId, doctorId, dir]);

  const filtered = type === "All" ? base : base.filter((r) => r.type === type);
  const shown = filtered.slice(0, visible);

  const grouped = useMemo(() => {
    const map = new Map<string, MedicalRecord[]>();
    shown.forEach((r) => {
      const key = formatDate(r.date, "MMMM yyyy");
      map.set(key, [...(map.get(key) ?? []), r]);
    });
    return Array.from(map.entries());
  }, [shown]);

  const handleExport = () => {
    const ok = exportCsv(
      "medical-records",
      filtered.map((r) => ({ ID: r.id, Patient: dir.patientName(r.patientId), Doctor: dir.doctorName(r.doctorId), Date: r.date, Type: r.type, Title: r.title, Description: r.description })),
    );
    if (ok) toast.success("Records exported to CSV");
    else toast.error("No records to export");
  };

  const abnormalLabs = records.filter((r) => r.labResults.some((l) => l.flag !== "Normal")).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Medical Records"
        description="Diagnoses, treatments, medications, lab results and clinician notes."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={handleExport}>
              Export CSV
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, record: null })}>
              Add record
            </Button>
          </>
        }
      />

      <Notice tone="warning">
        <span className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>Simulation only.</strong> Every medical record shown here is fictional demo data created for a portfolio project. This is not a clinical information system and must never be used for real patient care.
          </span>
        </span>
      </Notice>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total records" value={records.length} icon={<FileText className="size-5" />} />
        <StatCard label="Diagnoses" value={records.filter((r) => r.type === "Diagnosis").length} icon={<FileText className="size-5" />} tone="danger" />
        <StatCard label="Lab results" value={records.filter((r) => r.type === "Lab Result").length} icon={<FlaskConical className="size-5" />} tone="accent" />
        <StatCard label="Labs with flags" value={abnormalLabs} icon={<FlaskConical className="size-5" />} tone="warning" />
      </div>

      <Tabs
        value={type}
        onChange={(t) => {
          setType(t);
          setVisible(PAGE);
        }}
        tabs={[{ id: "All" as const, label: "All", count: base.length }, ...RECORD_TYPES.map((t) => ({ id: t, label: t, count: base.filter((r) => r.type === t).length }))]}
      />

      <FilterBar>
        <SearchInput className="lg:w-80" value={query} onChange={(v) => { setQuery(v); setVisible(PAGE); }} placeholder="Search diagnosis, patient or notes" />
        <FilterSelect label="Filter by patient" value={patientId} onChange={(v) => { setPatientId(v); setVisible(PAGE); }} className="lg:w-56">
          <option value="">All patients</option>
          {dir.patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.fullName}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by doctor" value={doctorId} onChange={(v) => { setDoctorId(v); setVisible(PAGE); }} className="lg:w-56">
          <option value="">All doctors</option>
          {dir.doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {filtered.length === 0 ? (
        <EmptyState icon={<FileText className="size-6" />} title="No records found" description="Adjust your filters or add a new record." action={<Button onClick={() => setFormState({ open: true, record: null })}>Add record</Button>} />
      ) : (
        <div className="space-y-8">
          {grouped.map(([month, list]) => (
            <section key={month}>
              <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted">{month}</h2>
              <ol className="relative space-y-4 border-l border-line pl-6">
                {list.map((r) => (
                  <li key={r.id} className="relative">
                    <span className="absolute -left-[31px] top-5 size-3 rounded-full border-2 border-bg bg-gradient-to-br from-primary to-accent" />
                    <p className="mb-1.5 text-xs font-medium text-ink-primary">{dir.patientName(r.patientId)}</p>
                    <RecordItem
                      record={r}
                      doctorName={dir.doctorName(r.doctorId)}
                      actions={
                        <>
                          <IconButton label={`Edit record ${r.id}`} onClick={() => setFormState({ open: true, record: r })}>
                            <Pencil className="size-4" />
                          </IconButton>
                          <IconButton label={`Delete record ${r.id}`} tone="danger" onClick={() => setToDelete(r)}>
                            <Trash2 className="size-4" />
                          </IconButton>
                        </>
                      }
                    />
                  </li>
                ))}
              </ol>
            </section>
          ))}
          {visible < filtered.length && (
            <div className="flex justify-center">
              <Button variant="secondary" onClick={() => setVisible((v) => v + PAGE)}>
                Load more ({filtered.length - visible} remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      <RecordFormModal open={formState.open} record={formState.record} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete record?"
        message={<>Record <strong className="text-fg">{toDelete?.id}</strong> ({toDelete?.title}) will be permanently deleted.</>}
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
