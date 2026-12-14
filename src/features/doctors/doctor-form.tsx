"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Input, Select, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Modal } from "@/components/ui/modal";
import { DOCTOR_STATUSES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { doctorSchema, type DoctorFormValues } from "@/lib/validation";
import { createDoctor, updateDoctor } from "@/services/hospital";
import type { Doctor } from "@/types";

function DoctorForm({ doctor, onClose }: { doctor: Doctor | null; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: doctor
      ? {
          fullName: doctor.fullName,
          specialization: doctor.specialization,
          departmentId: doctor.departmentId,
          experience: doctor.experience,
          phone: doctor.phone,
          email: doctor.email,
          status: doctor.status,
          consultationFee: doctor.consultationFee,
          qualifications: doctor.qualifications,
          bio: doctor.bio,
        }
      : { fullName: "Dr. ", specialization: "", departmentId: "", experience: 5, phone: "", email: "", status: "Available", consultationFee: 150, qualifications: "", bio: "" },
  });

  const mutation = useSimulatedAction<DoctorFormValues, Doctor | undefined>({
    action: (v) => {
      if (doctor) {
        updateDoctor(doctor.id, v);
        return undefined;
      }
      return createDoctor(v);
    },
    success: (created) => (created ? `${created.fullName} added to the medical team` : "Doctor profile updated"),
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Input wrapperClassName="sm:col-span-2" label="Full name" required error={errors.fullName?.message} {...register("fullName")} />
      <Input label="Specialization" required placeholder="e.g. Cardiologist" error={errors.specialization?.message} {...register("specialization")} />
      <Select label="Department" required error={errors.departmentId?.message} {...register("departmentId")}>
        <option value="">Select department</option>
        {dir.departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
      <Input label="Experience (years)" required type="number" min={0} error={errors.experience?.message} {...register("experience", { valueAsNumber: true })} />
      <Input label="Consultation fee (USD)" required type="number" min={0} error={errors.consultationFee?.message} {...register("consultationFee", { valueAsNumber: true })} />
      <Input label="Phone" required type="tel" error={errors.phone?.message} {...register("phone")} />
      <Input label="Email" required type="email" error={errors.email?.message} {...register("email")} />
      <Select label="Availability status" required error={errors.status?.message} {...register("status")}>
        {DOCTOR_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Input label="Qualifications" required placeholder="MD, FACC" error={errors.qualifications?.message} {...register("qualifications")} />
      <Textarea wrapperClassName="sm:col-span-2" label="Professional bio" error={errors.bio?.message} {...register("bio")} />
      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={doctor ? "Save changes" : "Add doctor"} />
      </div>
    </form>
  );
}

export function DoctorFormModal({ open, doctor, onClose }: { open: boolean; doctor: Doctor | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={doctor ? `Edit ${doctor.fullName}` : "Add new doctor"} description="Doctors are automatically added to the staff directory.">
      {open && <DoctorForm doctor={doctor} onClose={onClose} />}
    </Modal>
  );
}
