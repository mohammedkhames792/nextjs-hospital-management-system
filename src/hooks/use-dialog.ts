"use client";

import { useEffect, useId, useRef, type RefObject } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* Dialogs can be stacked (e.g. appointment details + delete confirmation), so scroll locking and keyboard handling are shared. */
const openDialogs: string[] = [];
let scrollLocks = 0;
let savedBody = { overflow: "", paddingRight: "" };

function lockScroll() {
  if (scrollLocks++ > 0) return;
  const { style } = document.body;
  savedBody = { overflow: style.overflow, paddingRight: style.paddingRight };
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  style.overflow = "hidden";
  if (scrollbar > 0) style.paddingRight = `${scrollbar}px`; // avoid a layout jump when the scrollbar disappears
}

function unlockScroll() {
  if (--scrollLocks > 0) return;
  scrollLocks = 0;
  document.body.style.overflow = savedBody.overflow;
  document.body.style.paddingRight = savedBody.paddingRight;
}

/**
 * Modal behaviour for any overlay panel: scroll lock, Escape to close (top-most dialog only),
 * Tab focus trap, initial focus, and focus restoration. Put the returned id on the panel as `data-modal-id`.
 * Initial focus goes to `[data-autofocus]`, else the first field, else the first focusable element.
 */
export function useDialog(open: boolean, onClose: () => void, panelRef: RefObject<HTMLElement | null>): string {
  const dialogId = useId();
  const onCloseRef = useRef(onClose);

  // Parents usually pass an inline arrow; keep the latest one without re-running the open/close effect below.
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openDialogs.push(dialogId);
    lockScroll();

    const onKey = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== dialogId) return; // only the top-most dialog reacts
      const panel = panelRef.current;
      if (!panel) return;
      if (e.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (nodes.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !panel.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !panel.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel || panel.contains(document.activeElement)) return;
      const target = panel.querySelector<HTMLElement>("[data-autofocus], input, select, textarea") ?? panel.querySelector<HTMLElement>(FOCUSABLE) ?? panel;
      target.focus();
    }, 60);

    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
      const index = openDialogs.indexOf(dialogId);
      if (index !== -1) openDialogs.splice(index, 1);
      unlockScroll();
      // Give focus back to whatever opened this dialog, unless that element lives inside a dialog that is closing too.
      const host = opener?.closest<HTMLElement>("[data-modal-id]");
      const hostStillOpen = !host || openDialogs.includes(host.dataset.modalId ?? "");
      if (opener?.isConnected && hostStillOpen) opener.focus();
    };
  }, [open, dialogId, panelRef]);

  return dialogId;
}
