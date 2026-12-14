import type { Invoice, PaymentStatus } from "@/types";
import { todayStr } from "@/lib/utils";

export function invoiceSubtotal(invoice: Invoice): number {
  return invoice.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
}

export function invoiceTotal(invoice: Invoice): number {
  const subtotal = invoiceSubtotal(invoice);
  const discounted = Math.max(0, subtotal - invoice.discount);
  return Math.round(discounted * (1 + invoice.taxRate / 100) * 100) / 100;
}

export function invoicePaid(invoice: Invoice): number {
  return Math.round(invoice.payments.reduce((sum, p) => sum + p.amount, 0) * 100) / 100;
}

export function invoiceBalance(invoice: Invoice): number {
  return Math.max(0, Math.round((invoiceTotal(invoice) - invoicePaid(invoice)) * 100) / 100);
}

export function invoiceStatus(invoice: Invoice): PaymentStatus {
  const total = invoiceTotal(invoice);
  const paid = invoicePaid(invoice);
  if (paid >= total) return "Paid";
  if (invoice.dueDate < todayStr()) return "Overdue";
  if (paid > 0) return "Partially Paid";
  return "Pending";
}
