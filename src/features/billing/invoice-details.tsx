"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FileDown, FileSpreadsheet, Pencil, Trash2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { PAYMENT_METHODS } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { invoiceBalance, invoicePaid, invoiceStatus, invoiceSubtotal, invoiceTotal } from "@/lib/billing";
import { exportInvoiceCsv, exportInvoiceHtml } from "@/lib/invoice-export";
import { formatCurrency, formatDate, todayStr } from "@/lib/utils";
import { paymentSchema, type PaymentFormValues } from "@/lib/validation";
import { deletePayment, recordPayment } from "@/services/hospital";
import type { Invoice } from "@/types";

function PaymentForm({ invoice }: { invoice: Invoice }) {
  const balance = invoiceBalance(invoice);
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({ resolver: zodResolver(paymentSchema), defaultValues: { amount: balance, date: todayStr(), method: "Card" } });

  const mutation = useSimulatedAction<PaymentFormValues>({
    action: (v) => recordPayment(invoice.id, { amount: v.amount, date: v.date, method: v.method }),
    success: "Payment recorded",
    latency: 350,
    onDone: () => reset({ amount: 0, date: todayStr(), method: "Card" }),
  });

  if (balance <= 0) return <p className="rounded-xl bg-success/10 px-4 py-3 text-sm text-ink-success">This invoice is fully paid.</p>;

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))} className="grid grid-cols-1 gap-3 rounded-xl border border-line bg-elevated/40 p-4 sm:grid-cols-3" noValidate>
      <Input label="Amount (USD)" type="number" step="0.01" error={errors.amount?.message} {...register("amount", { valueAsNumber: true })} />
      <Controller control={control} name="date" render={({ field }) => <DateField label="Payment date" value={field.value} onChange={field.onChange} error={errors.date?.message} fromYear={2020} toYear={new Date().getFullYear()} />} />
      <Select label="Method" error={errors.method?.message} {...register("method")}>
        {PAYMENT_METHODS.map((m) => (
          <option key={m}>{m}</option>
        ))}
      </Select>
      <div className="sm:col-span-3">
        <Button type="submit" size="sm" loading={mutation.isPending}>
          Record payment
        </Button>
        <span className="ml-3 text-xs text-muted">Outstanding: {formatCurrency(balance)}</span>
      </div>
    </form>
  );
}

export function InvoiceDetailsModal({ invoice, onClose, onEdit, onDelete }: { invoice: Invoice | null; onClose: () => void; onEdit: (i: Invoice) => void; onDelete: (i: Invoice) => void }) {
  const dir = useDirectory();
  const removePayment = (invoiceId: string, paymentId: string) => {
    deletePayment(invoiceId, paymentId);
    toast.success("Payment removed");
  };

  const names = invoice ? { patient: dir.patientName(invoice.patientId), doctor: dir.doctorName(invoice.doctorId) } : null;

  return (
    <Modal
      open={!!invoice}
      onClose={onClose}
      size="lg"
      title={invoice ? `Invoice ${invoice.id}` : "Invoice"}
      description={invoice ? `Issued ${formatDate(invoice.issueDate)} · Due ${formatDate(invoice.dueDate)}` : undefined}
      footer={
        invoice && names ? (
          <>
            <Button variant="secondary" icon={<FileSpreadsheet className="size-4" />} onClick={() => { exportInvoiceCsv(invoice, names); toast.success("Invoice exported as CSV"); }}>
              Export CSV
            </Button>
            <Button variant="secondary" icon={<FileDown className="size-4" />} onClick={() => { exportInvoiceHtml(invoice, names); toast.success("Invoice downloaded"); }}>
              Download invoice
            </Button>
            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => { onClose(); onEdit(invoice); }}>
              Edit
            </Button>
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={() => onDelete(invoice)}>
              Delete
            </Button>
          </>
        ) : undefined
      }
    >
      {invoice && names && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs text-muted">Billed to</p>
              <p className="text-base font-semibold text-fg">{names.patient}</p>
              <p className="text-xs text-muted">Attending: {names.doctor}</p>
            </div>
            <StatusBadge status={invoiceStatus(invoice)} />
          </div>

          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-left text-sm">
              <thead className="bg-elevated text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Description</th>
                  <th className="px-4 py-2.5 text-right font-medium">Qty</th>
                  <th className="px-4 py-2.5 text-right font-medium">Unit</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {invoice.items.map((i, idx) => (
                  <tr key={`${i.description}-${idx}`}>
                    <td className="px-4 py-2.5 text-fg">{i.description}</td>
                    <td className="px-4 py-2.5 text-right text-muted">{i.quantity}</td>
                    <td className="px-4 py-2.5 text-right text-muted">{formatCurrency(i.unitPrice)}</td>
                    <td className="px-4 py-2.5 text-right text-fg">{formatCurrency(i.quantity * i.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <dl className="ml-auto w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-muted"><dt>Subtotal</dt><dd>{formatCurrency(invoiceSubtotal(invoice))}</dd></div>
            <div className="flex justify-between text-muted"><dt>Discount</dt><dd>{invoice.discount > 0 ? "-" : ""}{formatCurrency(invoice.discount)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Tax ({invoice.taxRate}%)</dt><dd>{formatCurrency(invoiceTotal(invoice) - Math.max(0, invoiceSubtotal(invoice) - invoice.discount))}</dd></div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-semibold text-fg"><dt>Total</dt><dd>{formatCurrency(invoiceTotal(invoice))}</dd></div>
            <div className="flex justify-between text-ink-success"><dt>Paid</dt><dd>{formatCurrency(invoicePaid(invoice))}</dd></div>
            <div className="flex justify-between font-medium text-fg"><dt>Balance due</dt><dd>{formatCurrency(invoiceBalance(invoice))}</dd></div>
          </dl>

          {invoice.notes && <p className="rounded-xl bg-elevated/60 px-4 py-3 text-sm text-muted">Notes: {invoice.notes}</p>}

          <div>
            <h3 className="mb-3 text-sm font-semibold text-fg">Payment history</h3>
            {invoice.payments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-muted">No payments recorded yet.</p>
            ) : (
              <ul className="divide-y divide-line rounded-xl border border-line">
                {invoice.payments.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="text-fg">{formatCurrency(p.amount)}</p>
                      <p className="text-xs text-muted">{formatDate(p.date)} · {p.method}</p>
                    </div>
                    <IconButton label="Remove payment" tone="danger" onClick={() => removePayment(invoice.id, p.id)}>
                      <Trash2 className="size-4" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <PaymentForm key={`${invoice.id}-${invoice.payments.length}`} invoice={invoice} />
        </div>
      )}
    </Modal>
  );
}
