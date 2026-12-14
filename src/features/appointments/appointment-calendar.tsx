"use client";

import { format } from "date-fns";
import { useMemo, useState } from "react";
import { DayPicker, type DayButtonProps } from "react-day-picker";
import { StatusBadge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { useDirectory } from "@/hooks/use-directory";
import { cn, formatTime } from "@/lib/utils";
import type { Appointment } from "@/types";

interface CalendarProps {
  appointments: Appointment[];
  onSelect: (appointment: Appointment) => void;
  onCreate: (date: string) => void;
}

const TONE: Record<string, string> = {
  Scheduled: "bg-accent",
  Confirmed: "bg-primary",
  Completed: "bg-success",
  Cancelled: "bg-danger",
  "No Show": "bg-warning",
};

export function AppointmentCalendar({ appointments, onSelect, onCreate }: CalendarProps) {
  const dir = useDirectory();
  const [month, setMonth] = useState(new Date());
  const [selected, setSelected] = useState<Date>(new Date());

  const byDay = useMemo(() => {
    const map = new Map<string, Appointment[]>();
    for (const a of appointments) map.set(a.date, [...(map.get(a.date) ?? []), a]);
    return map;
  }, [appointments]);

  const DayButton = useMemo(
    () =>
      function CalendarDayButton({ day, modifiers, children, ...props }: DayButtonProps) {
        void modifiers;
        const list = byDay.get(format(day.date, "yyyy-MM-dd")) ?? [];
        return (
          <button {...props} className={cn(props.className, "relative flex flex-col items-center justify-center gap-1")}>
            <span>{children}</span>
            {list.length > 0 && (
              <span className="flex items-center gap-0.5" role="img" aria-label={`${list.length} appointment${list.length === 1 ? "" : "s"}`}>
                {list.slice(0, 3).map((a) => (
                  <span key={a.id} className={cn("size-1.5 rounded-full", TONE[a.status])} />
                ))}
                {list.length > 3 && <span className="text-[9px] leading-none text-muted">+{list.length - 3}</span>}
              </span>
            )}
          </button>
        );
      },
    [byDay],
  );

  const key = format(selected, "yyyy-MM-dd");
  const dayList = (byDay.get(key) ?? []).slice().sort((a, b) => a.time.localeCompare(b.time));

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[auto_1fr]">
      <Card className="hms-calendar overflow-x-auto p-4">
        <DayPicker
          mode="single"
          selected={selected}
          onSelect={(d) => d && setSelected(d)}
          month={month}
          onMonthChange={setMonth}
          showOutsideDays
          components={{ DayButton }}
        />
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-xs text-muted">
          {Object.entries(TONE).map(([label, cls]) => (
            <span key={label} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", cls)} /> {label}
            </span>
          ))}
        </div>
      </Card>

      <Card className="min-w-0">
        <CardHeader
          title={format(selected, "EEEE, MMMM d, yyyy")}
          description={`${dayList.length} appointment(s)`}
          action={
            <button type="button" onClick={() => onCreate(key)} className="rounded-lg bg-primary/15 px-3 py-1.5 text-xs font-medium text-ink-primary transition hover:bg-primary/25">
              + Schedule on this day
            </button>
          }
        />
        <ul className="space-y-2 p-4">
          {dayList.length === 0 && <li className="rounded-xl border border-dashed border-line px-4 py-12 text-center text-sm text-muted">No appointments on this day.</li>}
          {dayList.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => onSelect(a)} className="flex w-full items-center gap-4 rounded-xl border border-line bg-elevated/40 px-4 py-3 text-left transition hover:border-primary/50">
                <div className="w-[4.75rem] shrink-0 whitespace-nowrap text-sm font-semibold text-fg">{formatTime(a.time)}</div>
                <span className={cn("h-10 w-1 shrink-0 rounded-full", TONE[a.status])} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-fg">{dir.patientName(a.patientId)}</p>
                  <p className="truncate text-xs text-muted">
                    {dir.doctorName(a.doctorId)} · {a.type}
                  </p>
                </div>
                <StatusBadge status={a.status} />
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
