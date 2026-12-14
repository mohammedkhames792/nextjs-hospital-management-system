/**
 * Spreadsheet apps treat cells starting with = + - @ (or tab / CR) as formulas, which lets user-entered
 * text such as a patient name run code when the export is opened (CSV injection). Text cells get a leading
 * apostrophe; real numbers are left untouched so they stay numeric.
 */
const FORMULA_START = /^[=+\-@\t\r]/;

function escapeCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (typeof value === "string" && FORMULA_START.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const lines = [headers.map(escapeCell).join(",")];
  for (const row of rows) lines.push(headers.map((h) => escapeCell(row[h])).join(","));
  return lines.join("\n");
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Revoking synchronously can cancel the download in some browsers.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** UTF-8 byte-order mark: makes Excel decode non-ASCII names (e.g. Müller, Arabic) correctly. */
const BOM = "\uFEFF";

/** Returns false when there is nothing to export. */
export function exportCsv(filename: string, rows: Record<string, unknown>[]): boolean {
  if (rows.length === 0) return false;
  downloadFile(filename.endsWith(".csv") ? filename : `${filename}.csv`, BOM + toCsv(rows), "text/csv");
  return true;
}
