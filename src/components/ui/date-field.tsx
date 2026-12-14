"use client";

import { format, isValid, parseISO } from "date-fns";
import { CalendarDays } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";
import { controlClass, describedBy, Field } from "./field";

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  hint?: string;
  /** Year range for dropdown navigation */
  fromYear?: number;
  toYear?: number;
  disabled?: boolean;
  className?: string;
}

const POPOVER_WIDTH = 330;

/** Nearest ancestor that scrolls/clips (e.g. the modal body), falling back to the viewport. */
function clippingRight(el: HTMLElement): number {
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.body) {
    const { overflowX, overflowY } = getComputedStyle(node);
    if (/(auto|scroll|hidden)/.test(overflowX + overflowY)) return node.getBoundingClientRect().right;
    node = node.parentElement;
  }
  return window.innerWidth;
}

export function DateField({ label, value, onChange, error, required, hint, fromYear, toYear, disabled, className }: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const parsed = value ? parseISO(value) : undefined;
  const selected = parsed && isValid(parsed) ? parsed : undefined;
  const year = new Date().getFullYear();

  // Open towards the left when the calendar would otherwise be clipped by the modal / viewport edge.
  useLayoutEffect(() => {
    if (!open || !wrapRef.current) return;
    const left = wrapRef.current.getBoundingClientRect().left;
    setAlignRight(left + POPOVER_WIDTH > clippingRight(wrapRef.current) - 8);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (target: EventTarget | null) => !wrapRef.current?.contains(target as Node);
    const onDown = (e: MouseEvent) => {
      if (outside(e.target)) setOpen(false);
    };
    const onFocusIn = (e: FocusEvent) => {
      if (outside(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [open]);

  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={id} className={className}>
      <div ref={wrapRef} className="relative">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-describedby={describedBy(id, error, hint)}
          className={cn(controlClass, "flex h-10 items-center justify-between text-left", !selected && "text-muted/70", error && "border-danger focus:border-danger focus:ring-danger/30")}
        >
          <span>{selected ? format(selected, "MMM d, yyyy") : "Select date"}</span>
          <CalendarDays className="size-4 text-muted" aria-hidden />
        </button>
        {open && (
          <div
            role="dialog"
            aria-label={`Choose ${label.toLowerCase()}`}
            className={cn("absolute z-30 mt-2 rounded-xl border border-line bg-card p-3 shadow-2xl", alignRight ? "right-0" : "left-0")}
          >
            <DayPicker
              mode="single"
              selected={selected}
              defaultMonth={selected}
              captionLayout={fromYear || toYear ? "dropdown" : "label"}
              startMonth={new Date(fromYear ?? year - 5, 0)}
              endMonth={new Date(toYear ?? year + 3, 11)}
              onSelect={(date) => {
                if (date) {
                  onChange(format(date, "yyyy-MM-dd"));
                  setOpen(false);
                  triggerRef.current?.focus();
                }
              }}
            />
          </div>
        )}
      </div>
    </Field>
  );
}
