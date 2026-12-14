"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Button, IconButton } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Input, Select, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Modal } from "@/components/ui/modal";
import { LAB_FLAGS, RECORD_TYPES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { todayStr } from "@/lib/utils";
import { recordSchema, type RecordFormValues } from "@/lib/validation";
import { createRecord, updateRecord, type RecordInput } from "@/services/hospital";
import type { MedicalRecord } from "@/types";

function toDefaults(record: MedicalRecord | null, patientId?: string): RecordFormValues {
  if (record) {
    return {
      patientId: record.patientId,
      doctorId: record.doctorId,
      date: record.date,
      type: record.type,
      title: record.title,
      description: record.description,
      labResults: record.labResults,
      medName: record.medication?.name ?? "",
      medDosage: record.medication?.dosage ?? "",
      medFrequency: record.medication?.frequency ?? "",
      medDuration: record.medication?.duration ?? "",
    };
  }
  return { patientId: patientId ?? "", doctorId: "", date: todayStr(), type: "Diagnosis", title: "", description: "", labResults: [], medName: "", medDosage: "", medFrequency: "", medDuration: "" };
}

function RecordForm({ record, patientId, onClose }: { record: MedicalRecord | null; patientId?: string; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<RecordFormValues>({ resolver: zodResolver(recordSchema), defaultValues: toDefaults(record, patientId) });
  const { fields, append, remove } = useFieldArray({ control, name: "labResults" });
  const type = useWatch({ control, name: "type" });

  const mutation = useSimulatedAction<RecordFormValues, MedicalRecord | undefined>({
    action: (v) => {
      const payload: RecordInput = {
        patientId: v.patientId,
        doctorId: v.doctorId,
        date: v.date,
        type: v.type,
        title: v.title,
        description: v.description,
        labResults: v.type === "Lab Result" ? v.labResults : [],
        medication: v.type === "Medication" ? { name: v.medName, dosage: v.medDosage, frequency: v.medFrequency, duration: v.medDuration } : null,
      };
      if (record) {
        updateRecord(record.id, payload);
        return undefined;
      }
      return createRecord(payload);
    },
    success: (created) => (created ? `Record ${created.id} added` : "Record updated"),
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Select
        label="Patient"
        required
        error={errors.patientId?.message}
        {...register("patientId", {
          onChange: (e) => {
            const p = dir.patient(e.target.value as string);
            if (p?.doctorId && !getValues("doctorId")) setValue("doctorId", p.doctorId);
          },
        })}
      >
        <option value="">Select patient</option>
        {dir.patients.map((p) => (
          <option key={p.id} value={p.id}>
            {p.fullName} ({p.id})
          </option>
        ))}
      </Select>
      <Select label="Attending doctor" required error={errors.doctorId?.message} {...register("doctorId")}>
        <option value="">Select doctor</option>
        {dir.doctors.map((d) => (
          <option key={d.id} value={d.id}>
            {d.fullName}
          </option>
        ))}
      </Select>
      <Select label="Record type" required error={errors.type?.message} {...register("type")}>
        {RECORD_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </Select>
      <Controller control={control} name="date" render={({ field }) => <DateField label="Record date" required value={field.value} onChange={field.onChange} error={errors.date?.message} fromYear={2015} toYear={new Date().getFullYear()} />} />
      <Input wrapperClassName="sm:col-span-2" label="Title" required placeholder="e.g. Essential hypertension" error={errors.title?.message} {...register("title")} />
      <Textarea wrapperClassName="sm:col-span-2" label="Description / clinical notes" required error={errors.description?.message} {...register("description")} />

      {type === "Medication" && (
        <>
          <Input label="Medication" required error={errors.medName?.message} {...register("medName")} />
          <Input label="Dosage" required placeholder="500 mg" error={errors.medDosage?.message} {...register("medDosage")} />
          <Input label="Frequency" required placeholder="Twice daily" error={errors.medFrequency?.message} {...register("medFrequency")} />
          <Input label="Duration" required placeholder="7 days" error={errors.medDuration?.message} {...register("medDuration")} />
        </>
      )}

      {type === "Lab Result" && (
        <div className="space-y-3 sm:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Lab results</p>
            <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={() => append({ test: "", value: "", unit: "", range: "", flag: "Normal" })}>
              Add result
            </Button>
          </div>
          {typeof errors.labResults?.message === "string" && <p role="alert" className="text-xs text-ink-danger">{errors.labResults.message}</p>}
          {errors.labResults?.root?.message && <p role="alert" className="text-xs text-ink-danger">{errors.labResults.root.message}</p>}
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-2 gap-2 rounded-xl border border-line bg-elevated/40 p-3 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr_1fr_auto] lg:items-start">
              <Input label="Test" error={errors.labResults?.[i]?.test?.message} {...register(`labResults.${i}.test`)} />
              <Input label="Value" error={errors.labResults?.[i]?.value?.message} {...register(`labResults.${i}.value`)} />
              <Input label="Unit" {...register(`labResults.${i}.unit`)} />
              <Input label="Reference" {...register(`labResults.${i}.range`)} />
              <Select label="Flag" {...register(`labResults.${i}.flag`)}>
                {LAB_FLAGS.map((fl) => (
                  <option key={fl}>{fl}</option>
                ))}
              </Select>
              <IconButton label="Remove result" tone="danger" className="lg:mt-6" onClick={() => remove(i)}>
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          ))}
        </div>
      )}

      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={record ? "Save changes" : "Add record"} />
      </div>
    </form>
  );
}

export function RecordFormModal({ open, record, patientId, onClose }: { open: boolean; record: MedicalRecord | null; patientId?: string; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="lg" title={record ? `Edit record · ${record.id}` : "Add medical record"} description="Fictional demo data only.">
      {open && <RecordForm record={record} patientId={patientId} onClose={onClose} />}
    </Modal>
  );
}
