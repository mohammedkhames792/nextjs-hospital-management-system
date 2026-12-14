import { invoiceBalance, invoicePaid, invoiceStatus, invoiceSubtotal, invoiceTotal } from "@/lib/billing";
import { downloadFile, exportCsv } from "@/lib/csv";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice } from "@/types";

interface Names {
  patient: string;
  doctor: string;
}

const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function exportInvoiceCsv(invoice: Invoice, names: Names): boolean {
  return exportCsv(
    `invoice-${invoice.id}`,
    invoice.items.map((item) => ({
      Invoice: invoice.id,
      Patient: names.patient,
      Doctor: names.doctor,
      IssueDate: invoice.issueDate,
      DueDate: invoice.dueDate,
      Description: item.description,
      Quantity: item.quantity,
      UnitPrice: item.unitPrice,
      LineTotal: item.quantity * item.unitPrice,
      Status: invoiceStatus(invoice),
    })),
  );
}

/** Downloads a standalone, printable HTML invoice. */
export function exportInvoiceHtml(invoice: Invoice, names: Names): void {
  const rows = invoice.items
    .map(
      (i) =>
        `<tr><td>${esc(i.description)}</td><td class="r">${i.quantity}</td><td class="r">${formatCurrency(i.unitPrice)}</td><td class="r">${formatCurrency(i.quantity * i.unitPrice)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invoice ${invoice.id}</title>
<style>
body{font-family:Inter,Arial,sans-serif;color:#0f172a;max-width:760px;margin:40px auto;padding:0 24px}
h1{margin:0;font-size:28px;color:#4f46e5}.muted{color:#64748b;font-size:13px}
table{width:100%;border-collapse:collapse;margin-top:28px}th,td{padding:10px 8px;border-bottom:1px solid #e2e8f0;text-align:left;font-size:14px}
th{background:#f1f5f9;font-size:12px;text-transform:uppercase;letter-spacing:.05em}.r{text-align:right}
.tot{margin-top:20px;margin-left:auto;width:280px;font-size:14px}.tot div{display:flex;justify-content:space-between;padding:4px 0}
.grand{font-weight:700;font-size:16px;border-top:2px solid #0f172a;margin-top:6px;padding-top:8px!important}
.badge{display:inline-block;padding:3px 10px;border-radius:99px;background:#e0e7ff;color:#3730a3;font-size:12px;font-weight:600}
.note{margin-top:40px;padding:12px;border:1px dashed #f59e0b;background:#fffbeb;color:#92400e;font-size:12px;border-radius:8px}
.print{float:right;padding:8px 14px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;font:inherit;font-size:13px;cursor:pointer}
@media print{.print{display:none}}
</style></head><body>
<button class="print" type="button" onclick="window.print()">Print</button>
<h1>MediCore HMS</h1><p class="muted">Invoice ${invoice.id} &middot; <span class="badge">${invoiceStatus(invoice)}</span></p>
<p><strong>Billed to:</strong> ${esc(names.patient)}<br><strong>Attending doctor:</strong> ${esc(names.doctor)}<br>
<span class="muted">Issued ${formatDate(invoice.issueDate)} &middot; Due ${formatDate(invoice.dueDate)}</span></p>
<table><thead><tr><th>Description</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
<div class="tot">
<div><span>Subtotal</span><span>${formatCurrency(invoiceSubtotal(invoice))}</span></div>
<div><span>Discount</span><span>${invoice.discount > 0 ? "-" : ""}${formatCurrency(invoice.discount)}</span></div>
<div><span>Tax (${invoice.taxRate}%)</span><span>${formatCurrency(invoiceTotal(invoice) - Math.max(0, invoiceSubtotal(invoice) - invoice.discount))}</span></div>
<div class="grand"><span>Total</span><span>${formatCurrency(invoiceTotal(invoice))}</span></div>
<div><span>Paid</span><span>${formatCurrency(invoicePaid(invoice))}</span></div>
<div><span>Balance due</span><span>${formatCurrency(invoiceBalance(invoice))}</span></div>
</div>
<p class="note">Portfolio simulation: this invoice contains fictional data and is not a real financial document.</p>
</body></html>`;
  downloadFile(`invoice-${invoice.id}.html`, html, "text/html");
}
