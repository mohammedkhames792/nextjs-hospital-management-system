"use client";

import { AlertCircle, CircleDollarSign, Download, Eye, FileDown, Pencil, Plus, Receipt, Trash2, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { GroupedBarChart } from "@/components/charts/charts";
import { StatusBadge } from "@/components/ui/badge";
import { Button, IconButton } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { FilterSelect } from "@/components/ui/field";
import { ConfirmDialog } from "@/components/ui/modal";
import { EmptyState, FilterBar, PageHeader, SearchInput, StatCard, Tabs } from "@/components/ui/misc";
import { PAYMENT_METHODS, PAYMENT_STATUSES } from "@/constants/domain";
import { useDirectory } from "@/hooks/use-directory";
import { useHospitalStats } from "@/hooks/use-hospital-stats";
import { useSimulatedAction } from "@/hooks/use-simulated-action";
import { revenueSeries } from "@/lib/analytics";
import { invoiceBalance, invoicePaid, invoiceStatus, invoiceTotal } from "@/lib/billing";
import { exportCsv } from "@/lib/csv";
import { exportInvoiceHtml } from "@/lib/invoice-export";
import { formatCurrency, formatDate } from "@/lib/utils";
import { deleteInvoice } from "@/services/hospital";
import { useBillingStore } from "@/stores";
import type { Invoice, Payment } from "@/types";
import { InvoiceDetailsModal } from "./invoice-details";
import { InvoiceFormModal } from "./invoice-form";

type Tab = "invoices" | "payments";
type PaymentRow = Payment & { invoiceId: string; patientId: string };

export function BillingView() {
  const invoices = useBillingStore((s) => s.items);
  const dir = useDirectory();
  const stats = useHospitalStats();
  const [tab, setTab] = useState<Tab>("invoices");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [formState, setFormState] = useState<{ open: boolean; invoice: Invoice | null }>({ open: false, invoice: null });
  const [detailId, setDetailId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Invoice | null>(null);

  const deleteMutation = useSimulatedAction<string>({
    action: (id) => deleteInvoice(id),
    success: "Invoice deleted",
    onDone: () => {
      setToDelete(null);
      setDetailId(null);
    },
  });

  const chart = useMemo(() => revenueSeries(invoices, "ytd"), [invoices]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((i) => {
      if (q && !`${i.id} ${dir.patientName(i.patientId)} ${dir.doctorName(i.doctorId)}`.toLowerCase().includes(q)) return false;
      if (status && invoiceStatus(i) !== status) return false;
      return true;
    });
  }, [invoices, query, status, dir]);

  const payments = useMemo<PaymentRow[]>(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .flatMap((i) => i.payments.map((p) => ({ ...p, invoiceId: i.id, patientId: i.patientId })))
      .filter((p) => {
        if (q && !`${p.invoiceId} ${p.id} ${dir.patientName(p.patientId)}`.toLowerCase().includes(q)) return false;
        return !method || p.method === method;
      });
  }, [invoices, query, method, dir]);

  const detail = invoices.find((i) => i.id === detailId) ?? null;
  const overdue = invoices.filter((i) => invoiceStatus(i) === "Overdue").length;

  const exportInvoices = () => {
    const ok = exportCsv(
      "invoices",
      filtered.map((i) => ({ Invoice: i.id, Patient: dir.patientName(i.patientId), Doctor: dir.doctorName(i.doctorId), Issued: i.issueDate, Due: i.dueDate, Total: invoiceTotal(i), Paid: invoicePaid(i), Balance: invoiceBalance(i), Status: invoiceStatus(i) })),
    );
    if (ok) toast.success("Invoices exported to CSV");
    else toast.error("No invoices to export");
  };
  const exportPayments = () => {
    const ok = exportCsv("payments", payments.map((p) => ({ Payment: p.id, Invoice: p.invoiceId, Patient: dir.patientName(p.patientId), Date: p.date, Method: p.method, Amount: p.amount })));
    if (ok) toast.success("Payment history exported to CSV");
    else toast.error("No payments to export");
  };

  const invoiceColumns: Column<Invoice>[] = [
    { id: "id", header: "Invoice", sortValue: (i) => i.id, cell: (i) => <span className="font-mono text-xs font-medium text-fg">{i.id}</span> },
    { id: "patient", header: "Patient", sortValue: (i) => dir.patientName(i.patientId), cell: (i) => <div><p className="font-medium text-fg">{dir.patientName(i.patientId)}</p><p className="text-xs text-muted md:hidden">{formatDate(i.issueDate)}</p></div> },
    { id: "issued", header: "Issued", sortValue: (i) => i.issueDate, hideBelow: "md", cell: (i) => <span className="whitespace-nowrap text-muted">{formatDate(i.issueDate)}</span> },
    { id: "due", header: "Due", sortValue: (i) => i.dueDate, hideBelow: "lg", cell: (i) => <span className="whitespace-nowrap text-muted">{formatDate(i.dueDate)}</span> },
    { id: "total", header: "Total", sortValue: (i) => invoiceTotal(i), align: "right", cell: (i) => <span className="font-medium text-fg">{formatCurrency(invoiceTotal(i))}</span> },
    { id: "balance", header: "Balance", sortValue: (i) => invoiceBalance(i), hideBelow: "sm", align: "right", cell: (i) => <span className="text-muted">{formatCurrency(invoiceBalance(i))}</span> },
    { id: "status", header: "Status", sortValue: (i) => invoiceStatus(i), cell: (i) => <StatusBadge status={invoiceStatus(i)} /> },
    {
      id: "actions",
      sticky: true,
      header: "Actions",
      align: "right",
      cell: (i) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <IconButton label={`View invoice ${i.id}`} onClick={() => setDetailId(i.id)}>
            <Eye className="size-4" />
          </IconButton>
          <IconButton
            label={`Export invoice ${i.id}`}
            onClick={() => {
              exportInvoiceHtml(i, { patient: dir.patientName(i.patientId), doctor: dir.doctorName(i.doctorId) });
              toast.success(`Invoice ${i.id} downloaded`);
            }}
          >
            <FileDown className="size-4" />
          </IconButton>
          <IconButton label={`Edit invoice ${i.id}`} onClick={() => setFormState({ open: true, invoice: i })}>
            <Pencil className="size-4" />
          </IconButton>
          <IconButton label={`Delete invoice ${i.id}`} tone="danger" onClick={() => setToDelete(i)}>
            <Trash2 className="size-4" />
          </IconButton>
        </div>
      ),
    },
  ];

  const paymentColumns: Column<PaymentRow>[] = [
    { id: "date", header: "Date", sortValue: (p) => p.date, cell: (p) => <span className="whitespace-nowrap text-fg">{formatDate(p.date)}</span> },
    { id: "patient", header: "Patient", sortValue: (p) => dir.patientName(p.patientId), cell: (p) => <span className="font-medium text-fg">{dir.patientName(p.patientId)}</span> },
    { id: "invoice", header: "Invoice", hideBelow: "sm", sortValue: (p) => p.invoiceId, cell: (p) => <button type="button" onClick={() => setDetailId(p.invoiceId)} className="font-mono text-xs text-ink-primary hover:underline">{p.invoiceId}</button> },
    { id: "method", header: "Method", hideBelow: "md", sortValue: (p) => p.method, cell: (p) => <span className="text-muted">{p.method}</span> },
    { id: "amount", header: "Amount", align: "right", sortValue: (p) => p.amount, cell: (p) => <span className="font-semibold text-ink-success">{formatCurrency(p.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Billing & Payments"
        description="Invoices, payment tracking and revenue statistics (simulated)."
        actions={
          <>
            <Button variant="secondary" icon={<Download className="size-4" />} onClick={tab === "invoices" ? exportInvoices : exportPayments}>
              Export CSV
            </Button>
            <Button icon={<Plus className="size-4" />} onClick={() => setFormState({ open: true, invoice: null })}>
              Create invoice
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total billed" value={formatCurrency(stats.billed, true)} icon={<Receipt className="size-5" />} />
        <StatCard label="Collected" value={formatCurrency(stats.collected, true)} icon={<CircleDollarSign className="size-5" />} tone="success" hint={`${stats.collectionRate}% collection rate`} />
        <StatCard label="Outstanding" value={formatCurrency(stats.outstanding, true)} icon={<Wallet className="size-5" />} tone="warning" />
        <StatCard label="Overdue invoices" value={overdue} icon={<AlertCircle className="size-5" />} tone="danger" />
      </div>

      <Card>
        <CardHeader title="Revenue statistics" description="Billed vs. collected, this year" />
        <div className="p-5 pt-4">
          <GroupedBarChart currency height={240} data={chart} series={[{ key: "Billed", color: "#8B5CF6" }, { key: "Collected", color: "#10B981" }]} />
        </div>
      </Card>

      <Tabs value={tab} onChange={setTab} tabs={[{ id: "invoices", label: "Invoices", count: filtered.length }, { id: "payments", label: "Payment history", count: payments.length }]} />

      <FilterBar>
        <SearchInput className="lg:w-80" value={query} onChange={setQuery} placeholder={tab === "invoices" ? "Search invoice, patient or doctor" : "Search payment, invoice or patient"} />
        {tab === "invoices" ? (
          <FilterSelect label="Filter by payment status" value={status} onChange={setStatus} className="lg:w-48">
            <option value="">All payment statuses</option>
            {PAYMENT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </FilterSelect>
        ) : (
          <FilterSelect label="Filter by payment method" value={method} onChange={setMethod} className="lg:w-48">
            <option value="">All methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </FilterSelect>
        )}
      </FilterBar>

      {tab === "invoices" ? (
        <DataTable
          caption="Invoices"
          data={filtered}
          columns={invoiceColumns}
          rowKey={(i) => i.id}
          onRowClick={(i) => setDetailId(i.id)}
          defaultSort={{ id: "issued", dir: "desc" }}
          empty={<EmptyState icon={<Receipt className="size-6" />} title="No invoices found" description="Create an invoice or adjust your filters." action={<Button onClick={() => setFormState({ open: true, invoice: null })}>Create invoice</Button>} />}
        />
      ) : (
        <DataTable
          caption="Payment history"
          data={payments}
          columns={paymentColumns}
          rowKey={(p) => p.id}
          defaultSort={{ id: "date", dir: "desc" }}
          empty={<EmptyState icon={<Wallet className="size-6" />} title="No payments found" description="Recorded payments will appear here." />}
        />
      )}

      <InvoiceDetailsModal invoice={detail} onClose={() => setDetailId(null)} onEdit={(i) => setFormState({ open: true, invoice: i })} onDelete={(i) => setToDelete(i)} />
      <InvoiceFormModal open={formState.open} invoice={formState.invoice} onClose={() => setFormState((s) => ({ ...s, open: false }))} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete invoice?"
        message={<>Invoice <strong className="text-fg">{toDelete?.id}</strong> and its payment history will be permanently deleted. Revenue statistics will update.</>}
        loading={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </div>
  );
}
