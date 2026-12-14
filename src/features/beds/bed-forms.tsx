"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Notice } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { BED_TYPES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { assignBedSchema, bedSchema, roomSchema, type AssignBedValues, type BedFormValues, type RoomFormValues } from "@/lib/validation";
import { assignPatientToBed, createBed, createRoom, updateBed } from "@/services/hospital";
import { useBedsStore } from "@/stores";
import type { Bed } from "@/types";

/* ---------------- Bed ---------------- */
function BedForm({ bed, onClose }: { bed: Bed | null; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<BedFormValues>({
    resolver: zodResolver(bedSchema),
    defaultValues: bed
      ? { roomNumber: bed.roomNumber, label: bed.label, departmentId: bed.departmentId, type: bed.type, status: bed.status, dailyRate: bed.dailyRate, floor: bed.floor }
      : { roomNumber: "", label: "Bed A", departmentId: "", type: "General", status: "Available", dailyRate: 340, floor: 1 },
  });
  const occupied = bed?.status === "Occupied";

  const mutation = useSimulatedAction<BedFormValues, Bed | undefined>({
    action: (v) => {
      if (bed) {
        updateBed(bed.id, v);
        return undefined;
      }
      return createBed(v);
    },
    success: (created) => (created ? `Bed ${created.id} added` : "Bed updated"),
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Input label="Room number" required placeholder="301" error={errors.roomNumber?.message} {...register("roomNumber")} />
      <Input label="Bed label" required placeholder="Bed A" error={errors.label?.message} {...register("label")} />
      <Select label="Department" required error={errors.departmentId?.message} {...register("departmentId")}>
        <option value="">Select department</option>
        {dir.departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
      <Select label="Bed type" required error={errors.type?.message} {...register("type")}>
        {BED_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </Select>
      <Select label="Status" required error={errors.status?.message} hint={occupied ? "Discharge the patient to change status." : "Use “Assign patient” to occupy a bed."} {...register("status")}>
        {(occupied ? ["Occupied"] : ["Available", "Reserved", "Maintenance"]).map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Input label="Floor" required type="number" min={0} error={errors.floor?.message} {...register("floor", { valueAsNumber: true })} />
      <Input label="Daily rate (USD)" required type="number" min={0} error={errors.dailyRate?.message} {...register("dailyRate", { valueAsNumber: true })} />
      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={bed ? "Save changes" : "Add bed"} />
      </div>
    </form>
  );
}

export function BedFormModal({ open, bed, onClose }: { open: boolean; bed: Bed | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={bed ? `Edit bed · Room ${bed.roomNumber} ${bed.label}` : "Add bed"}>
      {open && <BedForm bed={bed} onClose={onClose} />}
    </Modal>
  );
}

/* ---------------- Room ---------------- */
function RoomForm({ onClose }: { onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RoomFormValues>({ resolver: zodResolver(roomSchema), defaultValues: { roomNumber: "", departmentId: "", type: "General", bedCount: 2, dailyRate: 340, floor: 1 } });

  const mutation = useSimulatedAction<RoomFormValues, number>({
    action: (v) => createRoom(v),
    success: (count, v) => `Room ${v.roomNumber} created with ${count} bed(s)`,
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Input label="Room number" required placeholder="412" error={errors.roomNumber?.message} {...register("roomNumber")} />
      <Input label="Number of beds" required type="number" min={1} max={8} error={errors.bedCount?.message} {...register("bedCount", { valueAsNumber: true })} />
      <Select label="Department" required error={errors.departmentId?.message} {...register("departmentId")}>
        <option value="">Select department</option>
        {dir.departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
      <Select label="Room type" required error={errors.type?.message} {...register("type")}>
        {BED_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </Select>
      <Input label="Floor" required type="number" min={0} error={errors.floor?.message} {...register("floor", { valueAsNumber: true })} />
      <Input label="Daily rate per bed (USD)" required type="number" min={0} error={errors.dailyRate?.message} {...register("dailyRate", { valueAsNumber: true })} />
      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel="Create room" />
      </div>
    </form>
  );
}

export function RoomFormModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Add room" description="Creates a room with the requested number of beds.">
      {open && <RoomForm onClose={onClose} />}
    </Modal>
  );
}

/* ---------------- Assign ---------------- */
function AssignForm({ bed, onClose }: { bed: Bed; onClose: () => void }) {
  const dir = useDirectory();
  const beds = useBedsStore((s) => s.items);
  const options = useMemo(() => {
    const occupiedBy = new Set(beds.filter((b) => b.patientId).map((b) => b.patientId));
    return dir.patients.filter((p) => !occupiedBy.has(p.id) && p.status !== "Discharged");
  }, [beds, dir.patients]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AssignBedValues>({ resolver: zodResolver(assignBedSchema), defaultValues: { patientId: "" } });

  const mutation = useSimulatedAction<AssignBedValues>({
    action: (v) => assignPatientToBed(bed.id, v.patientId),
    success: (_, v) => `${dir.patientName(v.patientId)} assigned to Room ${bed.roomNumber} ${bed.label}`,
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="space-y-4" noValidate>
      <Notice>
        Bed {bed.label} · Room {bed.roomNumber} · {bed.type} · {dir.departmentName(bed.departmentId)}
      </Notice>
      <Select label="Patient" required error={errors.patientId?.message} hint="Only patients without a bed are listed. Outpatients are marked as admitted on assignment." {...register("patientId")}>
        <option value="">Select patient</option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.fullName} ({p.id}) — {p.status}
          </option>
        ))}
      </Select>
      <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel="Assign patient" />
    </form>
  );
}

export function AssignBedModal({ bed, onClose }: { bed: Bed | null; onClose: () => void }) {
  return (
    <Modal open={!!bed} onClose={onClose} size="sm" title="Assign patient to bed">
      {bed && <AssignForm key={bed.id} bed={bed} onClose={onClose} />}
    </Modal>
  );
}
