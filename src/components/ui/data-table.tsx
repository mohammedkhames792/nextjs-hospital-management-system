"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronsUpDown } from "lucide-react";
import { useId, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { controlClass } from "./field";

const HIDE_BELOW = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
  "2xl": "hidden 2xl:table-cell",
} as const;

// Opaque version of the header tint so sticky cells don't show scrolled content underneath.
const HEADER_BG = "bg-[color-mix(in_oklab,var(--elevated)_60%,var(--card))]";
const STICKY_EDGE = "shadow-[inset_1px_0_0_var(--line)]";

export interface Column<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  className?: string;
  /** Hides the column below this breakpoint (it is also left out of the compact mobile cards). */
  hideBelow?: keyof typeof HIDE_BELOW;
  align?: "left" | "right";
  /** Pins the column (row actions) to the right edge so it stays reachable while the table scrolls sideways. */
  sticky?: boolean;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string;
  pageSize?: number;
  onRowClick?: (row: T) => void;
  empty?: ReactNode;
  defaultSort?: { id: string; dir: "asc" | "desc" };
  caption: string;
}

type Sort = { id: string; dir: "asc" | "desc" } | null;

export function DataTable<T>({ data, columns, rowKey, pageSize = 10, onRowClick, empty, defaultSort, caption }: DataTableProps<T>) {
  const [sort, setSort] = useState<Sort>(defaultSort ?? null);
  const [page, setPage] = useState(1);
  const sortId = useId();

  const sorted = useMemo(() => {
    if (!sort) return data;
    const col = columns.find((c) => c.id === sort.id);
    if (!col?.sortValue) return data;
    const getValue = col.sortValue;
    const factor = sort.dir === "asc" ? 1 : -1;
    return [...data].sort((a, b) => {
      const av = getValue(a);
      const bv = getValue(b);
      if (typeof av === "number" && typeof bv === "number") return (av - bv) * factor;
      return String(av).localeCompare(String(bv), undefined, { numeric: true }) * factor;
    });
  }, [data, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const rows = sorted.slice(start, start + pageSize);

  const toggleSort = (id: string) => {
    setSort((prev) => (prev?.id === id ? (prev.dir === "asc" ? { id, dir: "desc" } : null) : { id, dir: "asc" }));
    setPage(1);
  };

  // Compact mobile cards: first essential column is the title, "status" is the badge, the rest are label/value pairs.
  const essential = columns.filter((c) => !c.hideBelow && !c.sticky);
  const primary = essential[0];
  const badge = essential.find((c) => c.id === "status" && c !== primary);
  const fields = essential.filter((c) => c !== primary && c !== badge);
  const actions = columns.find((c) => c.sticky);
  const sortable = columns.filter((c) => c.sortValue);

  if (data.length === 0 && empty) return <>{empty}</>;

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-card">
      {/* Mobile: stacked cards */}
      <div className="sm:hidden">
        {sortable.length > 0 && (
          <div className="flex items-center gap-2 border-b border-line px-4 py-3">
            <label htmlFor={sortId} className="sr-only">
              Sort by
            </label>
            <select
              id={sortId}
              value={sort?.id ?? ""}
              onChange={(e) => {
                setSort(e.target.value ? { id: e.target.value, dir: sort?.dir ?? "asc" } : null);
                setPage(1);
              }}
              className={cn(controlClass, "h-9 flex-1 text-xs")}
            >
              <option value="">Sort: default</option>
              {sortable.map((c) => (
                <option key={c.id} value={c.id}>
                  Sort: {c.header}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!sort}
              onClick={() => setSort((prev) => (prev ? { ...prev, dir: prev.dir === "asc" ? "desc" : "asc" } : prev))}
              aria-label={sort?.dir === "desc" ? "Sorted descending, switch to ascending" : "Sorted ascending, switch to descending"}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-line bg-elevated text-muted transition hover:text-fg disabled:opacity-40"
            >
              <ArrowUpDown className="size-4" />
            </button>
          </div>
        )}
        <ul aria-label={caption} className="divide-y divide-line">
          {rows.map((row) => (
            <li key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn("px-4 py-4", onRowClick && "cursor-pointer active:bg-elevated/60")}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">{primary?.cell(row)}</div>
                {badge && <div className="shrink-0">{badge.cell(row)}</div>}
              </div>
              {fields.length > 0 && (
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                  {fields.map((c) => (
                    <div key={c.id} className="min-w-0">
                      <dt className="text-muted">{c.header}</dt>
                      <dd className="mt-0.5 text-fg">{c.cell(row)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {actions && <div className="mt-3 flex justify-end border-t border-line pt-2">{actions.cell(row)}</div>}
            </li>
          ))}
        </ul>
      </div>

      {/* Tablet / desktop: table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line bg-elevated/60 text-xs uppercase tracking-wide text-muted">
              {columns.map((col) => {
                const active = sort?.id === col.id;
                return (
                  <th
                    key={col.id}
                    scope="col"
                    aria-sort={active ? (sort?.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={cn(
                      "whitespace-nowrap px-4 py-3 font-medium",
                      col.hideBelow && HIDE_BELOW[col.hideBelow],
                      col.align === "right" && "text-right",
                      col.sticky && cn("sticky right-0 z-10", HEADER_BG, STICKY_EDGE),
                    )}
                  >
                    {col.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.id)}
                        className={cn("inline-flex items-center gap-1 uppercase tracking-wide transition hover:text-fg", active && "text-fg")}
                      >
                        {col.header}
                        {active ? sort?.dir === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" /> : <ChevronsUpDown className="size-3 opacity-50" />}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={rowKey(row)} onClick={onRowClick ? () => onRowClick(row) : undefined} className={cn("group transition hover:bg-elevated/60", onRowClick && "cursor-pointer")}>
                {columns.map((col) => (
                  <td
                    key={col.id}
                    className={cn(
                      "px-4 py-3 align-middle",
                      col.hideBelow && HIDE_BELOW[col.hideBelow],
                      col.align === "right" && "text-right",
                      col.sticky && cn("sticky right-0 z-[1] bg-card transition group-hover:bg-[color-mix(in_oklab,var(--elevated)_60%,var(--card))]", STICKY_EDGE),
                      col.className,
                    )}
                  >
                    {col.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row">
        <p>{sorted.length === 0 ? "No results" : `Showing ${start + 1}–${Math.min(start + pageSize, sorted.length)} of ${sorted.length}`}</p>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} aria-label="Previous page" icon={<ChevronLeft className="size-4" />}>
            Prev
          </Button>
          <span className="min-w-20 text-center">
            Page {currentPage} of {totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)} aria-label="Next page">
            Next <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
