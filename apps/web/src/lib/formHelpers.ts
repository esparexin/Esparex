import { getPreferredScrollBehavior } from "@/lib/utils";
import type { RefObject } from "react";

const invalidSelector = '[aria-invalid="true"], input.border-destructive, select.border-destructive, textarea.border-destructive, [data-invalid="true"]';
const controlSelector = ':is(input:not([type="hidden"]), select, textarea, button, [tabindex]):not(:disabled, [aria-disabled="true"])';

export function focusFormControl(target: HTMLElement | null, block: ScrollLogicalPosition = "center"): boolean {
  if (!target || !target.getClientRects().length || target.closest("[inert]")) return false;
  target.scrollIntoView({ behavior: getPreferredScrollBehavior(), block });
  target.focus({ preventScroll: true });
  return true;
}

export function focusFieldError(name: string) {
  if (typeof document === "undefined") return;
  for (const field of document.getElementsByName(name)) {
    if (field.matches(controlSelector) && focusFormControl(field)) return;
  }
}

/** Invalid groups delegate focus to their first enabled control. */
export function scrollToFirstError(containerRef?: RefObject<HTMLElement | null>, block?: ScrollLogicalPosition): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") return false;

  const root = containerRef ? containerRef.current : document;
  if (!root) return false;
  for (const field of root.querySelectorAll<HTMLElement>(invalidSelector)) {
    const target = field.matches(controlSelector) ? field : field.querySelector<HTMLElement>(controlSelector);
    if (focusFormControl(target, block)) return true;
  }
  return false;
}
