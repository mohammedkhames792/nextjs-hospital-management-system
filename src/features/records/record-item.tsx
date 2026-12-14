import { Pill, Stethoscope } from "lucide-react";
import type { ReactNode } from "react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { STATUS_TONES } from "@/constants/status";
import { formatDate } from "@/lib/utils";
import type { MedicalRecord } from "@/types";

export function RecordItem({ record, doctorName, patientName, actions }: { record: MedicalRecord; doctorName: string; patientName?: string; actions?: ReactNode }) {
  return (
    <div className="rounded-xl border border-line bg-elevated/40 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={record.type} />
            <span className="text-xs text-muted">{formatDate(record.date)}</span>
          </div>
          <h3 className="mt-2 text-sm font-semibold text-fg">{record.title}</h3>
        </div>
        <div className="flex items-center gap-1">
          <span className="font-mono text-xs text-muted">{record.id}</span>
          {actions}
        </div>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-muted">{record.description}</p>

      {record.medication && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-secondary/10 px-3 py-2 text-xs text-ink-secondary">
          <Pill className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong>{record.medication.name}</strong> · {record.medication.dosage} · {record.medication.frequency} · {record.medication.duration}
          </span>
        </div>
      )}

      {record.labResults.length > 0 && (
        <div className="mt-3 overflow-x-auto rounded-lg border border-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-elevated text-muted">
              <tr>
                <th className="px-3 py-2 font-medium">Test</th>
                <th className="px-3 py-2 font-medium">Result</th>
                <th className="px-3 py-2 font-medium">Reference</th>
                <th className="px-3 py-2 font-medium">Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {record.labResults.map((r, i) => (
                <tr key={`${r.test}-${i}`}>
                  <td className="px-3 py-2 text-fg">{r.test}</td>
                  <td className="px-3 py-2 font-medium text-fg">
                    {r.value} <span className="text-muted">{r.unit}</span>
                  </td>
                  <td className="px-3 py-2 text-muted">{r.range}</td>
                  <td className="px-3 py-2">
                    <Badge tone={STATUS_TONES[r.flag]}>{r.flag}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
        <Stethoscope className="size-3.5" /> {doctorName}
        {patientName && <span> · {patientName}</span>}
      </p>
    </div>
  );
}
