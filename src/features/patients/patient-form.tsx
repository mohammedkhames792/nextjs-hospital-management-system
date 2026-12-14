"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Button, IconButton } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Input, Select } from "@/components/ui/field";
import { FormActions, FormSection } from "@/components/ui/form-actions";
import { Modal } from "@/components/ui/modal";
import { BLOOD_GROUPS, GENDERS, PATIENT_STATUSES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { splitList, todayStr } from "@/lib/utils";
import { patientSchema, type PatientFormValues } from "@/lib/validation";
import { createPatient, updatePatient, type PatientInput } from "@/services/hospital";
import type { Patient } from "@/types";

function toDefaults(patient: Patient | null): PatientFormValues {
  if (patient) {
    return {
      fullName: patient.fullName,
      dob: patient.dob,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      bloodGroup: patient.bloodGroup,
      emergencyContactName: patient.emergencyContactName,
      emergencyContactPhone: patient.emergencyContactPhone,
      doctorId: patient.doctorId,
      departmentId: patient.departmentId,
      admissionDate: patient.admissionDate,
      status: patient.status,
      medicalHistory: patient.medicalHistory.join(", "),
      allergies: patient.allergies.join(", "),
      medications: patient.medications,
    };
  }
  return {
    fullName: "",
    dob: "",
    gender: "Male",
    phone: "",
    email: "",
    address: "",
    bloodGroup: "O+",
    emergencyContactName: "",
    emergencyContactPhone: "",
    doctorId: "",
    departmentId: "",
    admissionDate: todayStr(),
    status: "Outpatient",
    medicalHistory: "",
    allergies: "",
    medications: [],
  };
}

function PatientForm({ patient, onClose }: { patient: Patient | null; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<PatientFormValues>({ resolver: zodResolver(patientSchema), defaultValues: toDefaults(patient) });
  const { fields, append, remove } = useFieldArray({ control, name: "medications" });
  const departmentId = useWatch({ control, name: "departmentId" });
  const doctorOptions = useMemo(() => (departmentId ? dir.doctors.filter((d) => d.departmentId === departmentId) : dir.doctors), [departmentId, dir.doctors]);

  const mutation = useSimulatedAction<PatientFormValues, Patient | undefined>({
    action: (v) => {
      const payload: PatientInput = { ...v, medicalHistory: splitList(v.medicalHistory), allergies: splitList(v.allergies) };
      if (patient) {
        updatePatient(patient.id, payload);
        return undefined;
      }
      return createPatient(payload);
    },
    success: (created) => (created ? `Patient ${created.fullName} registered (${created.id})` : "Patient updated successfully"),
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-7" noValidate>
      <FormSection title="Personal information">
        <Input wrapperClassName="sm:col-span-2" label="Full name" required placeholder="e.g. Jordan Ellis" error={errors.fullName?.message} {...register("fullName")} />
        <Controller control={control} name="dob" render={({ field }) => <DateField label="Date of birth" required value={field.value} onChange={field.onChange} error={errors.dob?.message} fromYear={1920} toYear={new Date().getFullYear()} />} />
        <Select label="Gender" required error={errors.gender?.message} {...register("gender")}>
          {GENDERS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </Select>
        <Select label="Blood group" required error={errors.bloodGroup?.message} {...register("bloodGroup")}>
          {BLOOD_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </Select>
        <Input label="Phone number" required type="tel" placeholder="+1 (555) 010-1234" error={errors.phone?.message} {...register("phone")} />
        <Input label="Email" required type="email" placeholder="name@example.com" error={errors.email?.message} {...register("email")} />
        <Input wrapperClassName="sm:col-span-2" label="Address" required placeholder="Street, city, state" error={errors.address?.message} {...register("address")} />
      </FormSection>

      <FormSection title="Emergency contact">
        <Input label="Contact name" required error={errors.emergencyContactName?.message} {...register("emergencyContactName")} />
        <Input label="Contact phone" required type="tel" error={errors.emergencyContactPhone?.message} {...register("emergencyContactPhone")} />
      </FormSection>

      <FormSection title="Care assignment">
        <Select
          label="Department"
          required
          error={errors.departmentId?.message}
          {...register("departmentId", {
            onChange: (e) => {
              const id = e.target.value as string;
              const current = dir.doctor(getValues("doctorId"));
              if (current && current.departmentId !== id) setValue("doctorId", "");
            },
          })}
        >
          <option value="">Select department</option>
          {dir.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
        <Select
          label="Assigned doctor"
          required
          error={errors.doctorId?.message}
          {...register("doctorId", {
            onChange: (e) => {
              const doc = dir.doctor(e.target.value as string);
              if (doc) setValue("departmentId", doc.departmentId, { shouldValidate: true });
            },
          })}
        >
          <option value="">Select doctor</option>
          {doctorOptions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.fullName} — {d.specialization}
            </option>
          ))}
        </Select>
        <Controller control={control} name="admissionDate" render={({ field }) => <DateField label="Admission date" required value={field.value} onChange={field.onChange} error={errors.admissionDate?.message} fromYear={2015} toYear={new Date().getFullYear() + 1} />} />
        <Select label="Patient status" required error={errors.status?.message} {...register("status")}>
          {PATIENT_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </Select>
      </FormSection>

      <FormSection title="Medical profile (simulated)">
        <Input wrapperClassName="sm:col-span-2" label="Medical history" hint="Comma-separated, e.g. Hypertension, Asthma" error={errors.medicalHistory?.message} {...register("medicalHistory")} />
        <Input wrapperClassName="sm:col-span-2" label="Allergies" hint="Comma-separated, e.g. Penicillin, Latex" error={errors.allergies?.message} {...register("allergies")} />
        <div className="space-y-3 sm:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted">Current medications</p>
            <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={() => append({ name: "", dosage: "", frequency: "" })}>
              Add medication
            </Button>
          </div>
          {fields.length === 0 && <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-xs text-muted">No medications added.</p>}
          {fields.map((f, i) => (
            <div key={f.id} className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-elevated/40 p-3 sm:grid-cols-[1.4fr_1fr_1.2fr_auto] sm:items-start">
              <Input label="Medication" placeholder="Name" error={errors.medications?.[i]?.name?.message} {...register(`medications.${i}.name`)} />
              <Input label="Dosage" placeholder="10 mg" error={errors.medications?.[i]?.dosage?.message} {...register(`medications.${i}.dosage`)} />
              <Input label="Frequency" placeholder="Twice daily" error={errors.medications?.[i]?.frequency?.message} {...register(`medications.${i}.frequency`)} />
              <IconButton label="Remove medication" tone="danger" className="sm:mt-6" onClick={() => remove(i)}>
                <Trash2 className="size-4" />
              </IconButton>
            </div>
          ))}
        </div>
      </FormSection>

      <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={patient ? "Save changes" : "Register patient"} />
    </form>
  );
}

export function PatientFormModal({ open, patient, onClose }: { open: boolean; patient: Patient | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="lg" title={patient ? `Edit patient · ${patient.id}` : "Register new patient"} description="Fictional demo data only — never enter real patient information.">
      {open && <PatientForm patient={patient} onClose={onClose} />}
    </Modal>
  );
}
