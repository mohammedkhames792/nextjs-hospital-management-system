"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Input, Select, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Modal } from "@/components/ui/modal";
import { DEPARTMENT_STATUSES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { departmentSchema, type DepartmentFormValues } from "@/lib/validation";
import { createDepartment, updateDepartment } from "@/services/hospital";
import type { Department } from "@/types";

function DepartmentForm({ department, onClose }: { department: Department | null; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: department
      ? { name: department.name, code: department.code, description: department.description, headDoctorId: department.headDoctorId, floor: department.floor, phone: department.phone, status: department.status }
      : { name: "", code: "", description: "", headDoctorId: "", floor: 1, phone: "", status: "Active" },
  });

  const mutation = useSimulatedAction<DepartmentFormValues, Department | undefined>({
    action: (v) => {
      const payload = { ...v, code: v.code.toUpperCase() };
      if (department) {
        updateDepartment(department.id, payload);
        return undefined;
      }
      return createDepartment(payload);
    },
    success: (created) => (created ? `${created.name} department created` : "Department updated"),
    onDone: onClose,
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Input label="Department name" required error={errors.name?.message} {...register("name")} />
      <Input label="Code" required placeholder="CARD" maxLength={5} error={errors.code?.message} {...register("code")} />
      <Textarea wrapperClassName="sm:col-span-2" label="Description" required error={errors.description?.message} {...register("description")} />
      <Select label="Head of department" error={errors.headDoctorId?.message} {...register("headDoctorId")}>
        <option value="">Not assigned</option>
        {dir.doctors.map((d) => (
          <option key={d.id} value={d.id}>
            {d.fullName} — {dir.departmentName(d.departmentId)}
          </option>
        ))}
      </Select>
      <Select label="Status" required error={errors.status?.message} {...register("status")}>
        {DEPARTMENT_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Input label="Floor" required type="number" min={0} error={errors.floor?.message} {...register("floor", { valueAsNumber: true })} />
      <Input label="Phone" required type="tel" error={errors.phone?.message} {...register("phone")} />
      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={department ? "Save changes" : "Create department"} />
      </div>
    </form>
  );
}

export function DepartmentFormModal({ open, department, onClose }: { open: boolean; department: Department | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={department ? `Edit ${department.name}` : "Add department"}>
      {open && <DepartmentForm department={department} onClose={onClose} />}
    </Modal>
  );
}
