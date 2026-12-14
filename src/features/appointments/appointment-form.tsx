"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle } from "lucide-react";
import { useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { DateField } from "@/components/ui/date-field";
import { Select, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Notice } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { APPOINTMENT_STATUSES, APPOINTMENT_TYPES, TIME_SLOTS } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { formatTime, todayStr } from "@/lib/utils";
import { appointmentSchema, type AppointmentFormValues } from "@/lib/validation";
import { ACTIVE_STATUSES as BLOCKING, createAppointment, findAppointmentConflict, updateAppointment } from "@/services/hospital";
import { useAppointmentsStore } from "@/stores";
import type { Appointment } from "@/types";

function AppointmentForm({ appointment, defaults, onClose }: { appointment: Appointment | null; defaults?: Partial<AppointmentFormValues>; onClose: () => void }) {
  const dir = useDirectory();
  const appointments = useAppointmentsStore((s) => s.items);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    getValues,
    formState: { errors },
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: appointment
      ? {
          patientId: appointment.patientId,
          doctorId: appointment.doctorId,
          departmentId: appointment.departmentId,
          date: appointment.date,
          time: appointment.time,
          type: appointment.type,
          reason: appointment.reason,
          status: appointment.status,
        }
      : { patientId: "", doctorId: "", departmentId: "", date: todayStr(), time: "", type: "Consultation", reason: "", status: "Scheduled", ...defaults },
  });

  const [patientId, doctorId, departmentId, date, time, status] = useWatch({ control, name: ["patientId", "doctorId", "departmentId", "date", "time", "status"] });
  const doctorOptions = useMemo(() => (departmentId ? dir.doctors.filter((d) => d.departmentId === departmentId) : dir.doctors), [departmentId, dir.doctors]);
  const selectedDoctor = dir.doctor(doctorId);

  const takenSlots = useMemo(() => {
    const taken = new Set<string>();
    if (!doctorId || !date) return taken;
    for (const a of appointments) {
      if (a.id !== appointment?.id && a.doctorId === doctorId && a.date === date && BLOCKING.includes(a.status)) taken.add(a.time);
    }
    return taken;
  }, [appointments, doctorId, date, appointment?.id]);

  const conflict = useMemo(() => {
    if (!doctorId || !patientId || !date || !time || !BLOCKING.includes(status)) return null;
    return findAppointmentConflict({ doctorId, patientId, date, time }, appointment?.id, appointments);
  }, [doctorId, patientId, date, time, status, appointment?.id, appointments]);

  const mutation = useSimulatedAction<AppointmentFormValues, Appointment | undefined>({
    action: (v) => {
      if (appointment) {
        updateAppointment(appointment.id, v);
        return undefined;
      }
      return createAppointment(v);
    },
    success: (created) => (created ? `Appointment ${created.id} scheduled` : "Appointment updated"),
    onDone: onClose,
  });

  const submit = (v: AppointmentFormValues) => {
    if (BLOCKING.includes(v.status) || !appointment) {
      const found = BLOCKING.includes(v.status) ? findAppointmentConflict(v, appointment?.id) : null;
      if (found) {
        setError("time", { message: found.kind === "doctor" ? "This doctor is already booked at that time" : "This patient already has an appointment at that time" });
        return;
      }
    }
    if (dir.doctor(v.doctorId)?.status === "On Leave" && !appointment) {
      setError("doctorId", { message: "This doctor is currently on leave" });
      return;
    }
    mutation.mutate(v);
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="grid grid-cols-1 gap-4 sm:grid-cols-2" noValidate>
      <Select label="Patient" required wrapperClassName="sm:col-span-2" error={errors.patientId?.message} {...register("patientId")}>
        <option value="">Select patient</option>
        {dir.patients.map((p) => (
          <option key={p.id} value={p.id}>
            {p.fullName} ({p.id})
          </option>
        ))}
      </Select>
      <Select
        label="Department"
        required
        error={errors.departmentId?.message}
        {...register("departmentId", {
          onChange: (e) => {
            const current = dir.doctor(getValues("doctorId"));
            if (current && current.departmentId !== e.target.value) setValue("doctorId", "");
          },
        })}
      >
        <option value="">Select department</option>
        {dir.departments
          .filter((d) => d.status === "Active" || d.id === departmentId)
          .map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
      </Select>
      <Select
        label="Doctor"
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
            {d.fullName} — {d.status}
          </option>
        ))}
      </Select>
      <Controller control={control} name="date" render={({ field }) => <DateField label="Appointment date" required value={field.value} onChange={field.onChange} error={errors.date?.message} fromYear={new Date().getFullYear() - 2} toYear={new Date().getFullYear() + 2} />} />
      <Select label="Appointment time" required error={errors.time?.message} {...register("time")}>
        <option value="">Select time slot</option>
        {TIME_SLOTS.map((slot) => (
          <option key={slot} value={slot} disabled={takenSlots.has(slot)}>
            {formatTime(slot)}
            {takenSlots.has(slot) ? " — booked" : ""}
          </option>
        ))}
      </Select>
      <Select label="Appointment type" required error={errors.type?.message} {...register("type")}>
        {APPOINTMENT_TYPES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </Select>
      <Select label="Status" required error={errors.status?.message} {...register("status")}>
        {APPOINTMENT_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </Select>
      <Textarea wrapperClassName="sm:col-span-2" label="Reason for visit" required placeholder="Describe the reason for this visit" error={errors.reason?.message} {...register("reason")} />

      {conflict && (
        <div className="sm:col-span-2">
          <Notice tone="danger">
            <span className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>
                Scheduling conflict: {conflict.kind === "doctor" ? `${dir.doctorName(conflict.appointment.doctorId)} already has` : `${dir.patientName(conflict.appointment.patientId)} already has`} appointment {conflict.appointment.id} at {formatTime(conflict.appointment.time)} on this date. Choose another slot.
              </span>
            </span>
          </Notice>
        </div>
      )}
      {!conflict && selectedDoctor && selectedDoctor.status !== "Available" && (
        <div className="sm:col-span-2">
          <Notice tone="warning">{selectedDoctor.fullName} is currently marked as “{selectedDoctor.status}”. Confirm availability before booking.</Notice>
        </div>
      )}
      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={appointment ? "Save changes" : "Schedule appointment"} />
      </div>
    </form>
  );
}

export function AppointmentFormModal({ open, appointment, defaults, onClose }: { open: boolean; appointment: Appointment | null; defaults?: Partial<AppointmentFormValues>; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title={appointment ? `Edit appointment · ${appointment.id}` : "Schedule appointment"} description="Time slots already booked for the selected doctor are disabled.">
      {open && <AppointmentForm appointment={appointment} defaults={defaults} onClose={onClose} />}
    </Modal>
  );
}
