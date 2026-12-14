"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { Button, IconButton } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Input, Select, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { Modal } from "@/components/ui/modal";
import { SERVICE_CATALOG } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { formatCurrency, todayStr } from "@/lib/utils";
import { invoiceSchema, type InvoiceFormValues } from "@/lib/validation";
import { createInvoice, updateInvoice } from "@/services/hospital";
import type { Invoice } from "@/types";
import { addDays, format } from "date-fns";

function InvoiceForm({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  const dir = useDirectory();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<InvoiceFormValues>({
    resolver: zodResolver(invoiceSchema),
    defaultValues: invoice
      ? { patientId: invoice.patientId, doctorId: invoice.doctorId, issueDate: invoice.issueDate, dueDate: invoice.dueDate, items: invoice.items, discount: invoice.discount, taxRate: invoice.taxRate, notes: invoice.notes }
      : {
          patientId: "",
          doctorId: "",
          issueDate: todayStr(),
          dueDate: format(addDays(new Date(), 30), "yyyy-MM-dd"),
          items: [{ description: SERVICE_CATALOG[0].description, quantity: 1, unitPrice: SERVICE_CATALOG[0].price }],
          discount: 0,
          taxRate: 5,
          notes: "",
        },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const [items, discount, taxRate] = useWatch({ control, name: ["items", "discount", "taxRate"] });

  const totals = useMemo(() => {
    const subtotal = (items ?? []).reduce((s, i) => s + (Number(i?.quantity) || 0) * (Number(i?.unitPrice) || 0), 0);
    const applied = Math.min(Math.max(0, Number(discount) || 0), subtotal);
    const net = subtotal - applied;
    const tax = net * ((Number(taxRate) || 0) / 100);
    return { subtotal, discount: applied, tax, total: net + tax };
  }, [items, discount, taxRate]);

  const mutation = useSimulatedAction<InvoiceFormValues, Invoice | undefined>({
    action: (v) => {
      if (invoice) {
        updateInvoice(invoice.id, v);
        return undefined;
      }
      return createInvoice(v);
    },
    success: (created) => (created ? `Invoice ${created.id} created` : "Invoice updated"),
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
      <Controller control={control} name="issueDate" render={({ field }) => <DateField label="Issue date" required value={field.value} onChange={field.onChange} error={errors.issueDate?.message} fromYear={2020} toYear={new Date().getFullYear() + 1} />} />
      <Controller control={control} name="dueDate" render={({ field }) => <DateField label="Due date" required value={field.value} onChange={field.onChange} error={errors.dueDate?.message} fromYear={2020} toYear={new Date().getFullYear() + 2} />} />

      <div className="space-y-3 sm:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium text-muted">Line items</p>
          <div className="flex gap-2">
            <select
              aria-label="Add service from catalog"
              value=""
              onChange={(e) => {
                const svc = SERVICE_CATALOG.find((s) => s.description === e.target.value);
                if (svc) append({ description: svc.description, quantity: 1, unitPrice: svc.price });
              }}
              className="h-8 rounded-lg border border-line bg-elevated px-2 text-xs text-fg outline-hidden focus:border-primary"
            >
              <option value="">+ Add from catalog…</option>
              {SERVICE_CATALOG.map((s) => (
                <option key={s.description} value={s.description}>
                  {s.description} — {formatCurrency(s.price)}
                </option>
              ))}
            </select>
            <Button size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={() => append({ description: "", quantity: 1, unitPrice: 0 })}>
              Custom
            </Button>
          </div>
        </div>
        {typeof errors.items?.message === "string" && <p role="alert" className="text-xs text-ink-danger">{errors.items.message}</p>}
        {errors.items?.root?.message && <p role="alert" className="text-xs text-ink-danger">{errors.items.root.message}</p>}
        {fields.map((f, i) => (
          <div key={f.id} className="grid grid-cols-[1fr_5.5rem_7rem_auto] gap-2 rounded-xl border border-line bg-elevated/40 p-3 max-sm:grid-cols-2 sm:items-start">
            <Input wrapperClassName="max-sm:col-span-2" label="Description" error={errors.items?.[i]?.description?.message} {...register(`items.${i}.description`)} />
            <Input label="Qty" type="number" min={1} error={errors.items?.[i]?.quantity?.message} {...register(`items.${i}.quantity`, { valueAsNumber: true })} />
            <Input label="Unit price" type="number" step="0.01" min={0} error={errors.items?.[i]?.unitPrice?.message} {...register(`items.${i}.unitPrice`, { valueAsNumber: true })} />
            <IconButton label="Remove line item" tone="danger" className="sm:mt-6" disabled={fields.length === 1} onClick={() => remove(i)}>
              <Trash2 className="size-4" />
            </IconButton>
          </div>
        ))}
      </div>

      <Input label="Discount (USD)" type="number" step="0.01" min={0} error={errors.discount?.message} {...register("discount", { valueAsNumber: true })} />
      <Input label="Tax rate (%)" type="number" step="0.1" min={0} error={errors.taxRate?.message} {...register("taxRate", { valueAsNumber: true })} />
      <Textarea wrapperClassName="sm:col-span-2" label="Notes" error={errors.notes?.message} {...register("notes")} />

      <dl className="space-y-1.5 rounded-xl border border-line bg-elevated/50 p-4 text-sm sm:col-span-2">
        <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{formatCurrency(totals.subtotal)}</dd></div>
        {totals.discount > 0 && <div className="flex justify-between text-muted"><dt>Discount</dt><dd>-{formatCurrency(totals.discount)}</dd></div>}
        <div className="flex justify-between text-muted"><dt>Tax</dt><dd>{formatCurrency(totals.tax)}</dd></div>
        <div className="flex justify-between border-t border-line pt-2 text-base font-semibold text-fg"><dt>Total</dt><dd>{formatCurrency(totals.total)}</dd></div>
      </dl>

      <div className="sm:col-span-2">
        <FormActions onCancel={onClose} loading={mutation.isPending} submitLabel={invoice ? "Save changes" : "Create invoice"} />
      </div>
    </form>
  );
}

export function InvoiceFormModal({ open, invoice, onClose }: { open: boolean; invoice: Invoice | null; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} size="lg" title={invoice ? `Edit invoice · ${invoice.id}` : "Create invoice"} description="Fictional billing data for demonstration only.">
      {open && <InvoiceForm invoice={invoice} onClose={onClose} />}
    </Modal>
  );
}
