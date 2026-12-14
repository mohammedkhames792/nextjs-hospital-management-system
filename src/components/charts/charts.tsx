"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CHART_COLORS } from "@/constants/status";
import { formatCurrency } from "@/lib/utils";

export interface Series {
  key: string;
  color: string;
}

const AXIS_TICK = { fill: "var(--muted)", fontSize: 12 };

function ChartTooltip({ active, payload, label, currency }: { active?: boolean; payload?: ReadonlyArray<{ name?: string | number; value?: number | string; color?: string }>; label?: string | number; currency?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-card px-3 py-2 text-xs shadow-xl">
      {label !== undefined && <p className="mb-1 font-semibold text-fg">{label}</p>}
      {payload.map((p) => (
        <p key={String(p.name)} className="flex items-center gap-2 text-muted">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="font-semibold text-fg">{currency ? `$${Number(p.value).toLocaleString("en-US")}` : p.value}</span>
        </p>
      ))}
    </div>
  );
}

const legendStyle = { fontSize: 12, color: "var(--muted)" };

export function TrendAreaChart({ data, series, height = 280, currency }: { data: Record<string, string | number>[]; series: Series[]; height?: number; currency?: boolean }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`grad-${s.key.replace(/\s/g, "")}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.45} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={16} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={currency ? (v: number) => formatCurrency(v, true) : undefined} />
          <Tooltip content={<ChartTooltip currency={currency} />} />
          <Legend wrapperStyle={legendStyle} iconType="circle" />
          {series.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} fill={`url(#grad-${s.key.replace(/\s/g, "")})`} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GroupedBarChart({ data, series, stacked, height = 280, currency }: { data: Record<string, string | number>[]; series: Series[]; stacked?: boolean; height?: number; currency?: boolean }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={12} />
          <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} tickFormatter={currency ? (v: number) => formatCurrency(v, true) : undefined} />
          <Tooltip content={<ChartTooltip currency={currency} />} cursor={{ fill: "rgba(99,102,241,0.08)" }} />
          <Legend wrapperStyle={legendStyle} iconType="circle" />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} fill={s.color} stackId={stacked ? "a" : undefined} radius={stacked ? (i === series.length - 1 ? [4, 4, 0, 0] : 0) : [4, 4, 0, 0]} maxBarSize={36} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 200 }: { data: { name: string; value: number }[]; height?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="w-full">
      <div style={{ height }} className="relative w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="86%" paddingAngle={2} stroke="none">
              {data.map((d, i) => (
                <Cell key={d.name} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <p className="text-2xl font-semibold text-fg">{total}</p>
          <p className="text-[11px] text-muted">Total</p>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-xs text-muted">
        {data.map((d, i) => (
          <li key={d.name} className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} aria-hidden />
            {d.name}
            <span className="font-medium text-fg">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HorizontalBarChart({ data, color = "#6366F1", height = 280, currency }: { data: { name: string; value: number }[]; color?: string; height?: number; currency?: boolean }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="var(--line)" strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={AXIS_TICK} tickLine={false} axisLine={false} width={112} />
          <Tooltip content={<ChartTooltip currency={currency} />} cursor={{ fill: "rgba(99,102,241,0.08)" }} />
          <Bar dataKey="value" name="Total" fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
