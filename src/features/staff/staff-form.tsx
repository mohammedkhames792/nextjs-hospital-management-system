"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { DateField } from "@/components/ui/date-field";
import { Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Modal } from "@/components/ui/modal";
import { EMPLOYMENT_STATUSES, SHIFTS, STAFF_ROLES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { todayStr } from "@/lib/utils";
import { staffSchema, type StaffFormValues } from "@/lib/validation";
import { createStaff, updateStaff } from "@/services/hospital";
import type { StaffMember } from "@/types";

function StaffForm({ member, onClose }: { member: StaffMember | null; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
    defaultValues: member
      ? { fullName: member.fullName, role: member.role, jobTitle: member.jobTitle, departmentId: member.departmentId, phone: member.phone, email: member.email, status: member.status, shift: member.shift, hireDate: member.hireDate }
      : { fullName: "", role: "Nurse", jobTitle: "", departmentId: "", phone: "", email: "", status: "Active", shift: "Morning", hireDate: todayStr() },
  });

  const mutation = useSimulatedAction<StaffFormValues, StaffMember | undefined>({
    action: (v) => {
      if (member) {
        updateStaff(member.id, v);
        return undefined;
      }
      return createStaff(v);
    },
    success: (created) => (created ? `${created.fullName} added to staff` : "Staff record updated"),
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Input wrapperClassName="sm:col-span-2" label="Full name" required error={errors.fullName?.message} {...register("fullName")} />
      <Select label="Role" required disabled={!!member?.doctorId} hint={member?.doctorId ? "Managed from the Doctors module." : undefined} error={errors.role?.message} {...register("role")}>
        {STAFF_ROLES.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </Select>
      <Input label="Job title" required placeholder="e.g. Registered Nurse" error={errors.jobTitle?.message} {...register("jobTitle")} />
      <Select label="Department" required error={errors.departmentId?.message} {...register("departmentId")}>
        <option value="">Assign department</option>
        {dir.departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </Select>
      <Select label="Shift" required error={errors.shift?.message} {...register("shift")}>
        {SHIFTS.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Input label="Phone" required type="tel" error={errors.phone?.message} {...register("phone")} />
      <Input label="Email" required type="email" error={errors.email?.message} {...register("email")} />
      <Select label="Employment status" required error={errors.status?.message} {...register("status")}>
        {EMPLOYMENT_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Controller control={control} name="hireDate" render={({ field }) => <DateField label="Hire date" required value={field.value} onChange={field.onChange} error={errors.hireDate?.message} fromYear={2000} toYear={new Date().getFullYear()} />} />
      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={member ? "Save changes" : "Add staff member"} />
      </div>
    </form>
  );
}

export function StaffFormModal({ open, member, onClose }: { open: boolean; member: StaffMember | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={member ? `Edit ${member.fullName}` : "Add staff member"}>
      {open && <StaffForm member={member} onClose={onClose} />}
    </Modal>
  );
}
