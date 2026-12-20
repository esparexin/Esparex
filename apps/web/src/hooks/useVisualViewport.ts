"use client";

import { useCallback, useEffect, useRef, type MouseEvent } from "react";
import { useVisualViewport } from "@esparex/ui";

// WebKit leaves tapped buttons unfocused. Capture the opener before Radix mounts.
export function focusSheetTrigger(event: MouseEvent<HTMLButtonElement>) {
  event.currentTarget.focus({ preventScroll: true });
}

// A sheet owns its scroll. Ordinary forms may scroll the document, but
// floating controls and dialogs must never move the page behind them.
function fieldPanel(field: HTMLElement) {
  const sheet = field.closest("[data-keyboard-anchor]");

  for (let panel = field.parentElement; panel && panel !== document.body && (!sheet || sheet.contains(panel)); panel = panel.parentElement) {
    const style = getComputedStyle(panel);
    if (panel.scrollHeight > panel.clientHeight && /^(auto|scroll)$/.test(style.overflowY)) {
      return panel;
    }
    if (style.position === "fixed" || style.position === "sticky") return null;
  }
  return sheet || field.closest('[role="dialog"]') ? null : document.scrollingElement;
}

export function useWebKeyboardViewport() {
  const { isKeyboardOpen, viewportHeight, keyboardHeight } = useVisualViewport({ resetOnWidthChange: true, trackEditing: true });
  const last = useRef<{ field: HTMLElement; panel: Element; position: number } | null>(null);
  const frame = useRef<number | null>(null);
  const schedule = useCallback((event?: FocusEvent) => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    if (event) last.current = null;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const field = document.activeElement;
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)) return;
      const panel = fieldPanel(field);
      if (!panel) return;
      const previous = last.current;
      if (previous?.field === field && previous.panel === panel && previous.position !== panel.scrollTop) return;
      const rect = field.getBoundingClientRect();
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop ?? 0;
      const bounds = panel === document.scrollingElement
        ? { top, bottom: top + (viewport?.height ?? window.innerHeight) }
        : panel.getBoundingClientRect();
      if (rect.top <= bounds.top && rect.bottom >= bounds.bottom) return;
      const delta = Math.min(0, rect.top - bounds.top) || Math.max(0, rect.bottom - bounds.bottom);
      if (delta) panel.scrollBy({ top: Math.sign(delta) * Math.ceil(Math.abs(delta)), behavior: "instant" });
      last.current = { field, panel, position: panel.scrollTop };
    });
  }, []);

  useEffect(() => {
    if (!isKeyboardOpen) return;
    document.addEventListener("focusin", schedule);
    return () => {
      document.removeEventListener("focusin", schedule);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
      last.current = null;
    };
  }, [isKeyboardOpen, schedule]);

  useEffect(() => {
    if (isKeyboardOpen) schedule();
  }, [isKeyboardOpen, viewportHeight, schedule]);

  return keyboardHeight ? { height: keyboardHeight } : null;
}

/** Radix dispatches the opening event from its own focus scope, including nested sheets. */
export function focusSheetInput(event: Event) {
  const input = event.target instanceof HTMLElement
    ? event.target.querySelector<HTMLInputElement>('input:is([name="mobile"], [role="combobox"]):enabled')
    : null;
  if (!input) return;
  event.preventDefault();
  input.focus({ preventScroll: true });
}
