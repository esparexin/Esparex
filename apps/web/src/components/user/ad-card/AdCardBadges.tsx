"use client";
import type { ReactNode } from "react";
import { Zap, Power } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { type AdCardData, toAdRecord } from './useAdCardBase';

/* -------------------------------------------------------------------------- */
/* Condition resolution (robust multi-source resolution)                     */
/* -------------------------------------------------------------------------- */
export function resolveDeviceCondition(
  ad: AdCardData
): "power_on" | "power_off" | undefined {
  const adRecord = toAdRecord(ad);

  // 1. Direct fields check
  const raw =
    (typeof adRecord.deviceCondition === "string" ? adRecord.deviceCondition : undefined) ||
    (typeof adRecord.condition === "string" ? adRecord.condition : undefined) ||
    (adRecord.specs && typeof adRecord.specs === "object"
      ? (adRecord.specs as Record<string, unknown>).deviceCondition ||
        (adRecord.specs as Record<string, unknown>).condition
      : undefined);

  if (typeof raw === "string" && raw.trim()) {
    const norm = raw.toLowerCase().trim().replace(/[\s_-]+/g, "_");
    if (norm.includes("power_on") || norm.includes("powers_on") || norm === "working") return "power_on";
    if (norm.includes("power_off") || norm.includes("powers_off") || norm === "dead") return "power_off";
  }

  // 2. Fallback title parsing for explicit condition indicators
  const title = typeof ad.title === "string" ? ad.title.toLowerCase() : "";
  if (/powers?\s+on|\(power\s+on\)|-\s*power\s+on/.test(title)) return "power_on";
  if (/powers?\s+off|\(power\s+off\)|-\s*power\s+off/.test(title)) return "power_off";

  return undefined;
}

/* -------------------------------------------------------------------------- */
/* Badge design tokens                                                         */
/* -------------------------------------------------------------------------- */
export const BADGE_BASE =
  "border-0 text-tiny font-bold uppercase tracking-wide h-[18px] px-1.5 rounded-md shadow-sm flex items-center gap-1";

/* -------------------------------------------------------------------------- */
/* Promotion badge (image overlay — top-left)                                 */
/* -------------------------------------------------------------------------- */
export function isSpotlightAd(ad: AdCardData): boolean {
  const r = toAdRecord(ad);
  const status = typeof r.status === "string" ? r.status.toLowerCase() : "";
  if (status && status !== "live" && status !== "active") {
    return false;
  }
  const exp = r.spotlightExpiresAt ? new Date(String(r.spotlightExpiresAt)).getTime() : 0;
  return Boolean(
    ad.isSpotlight || r.isSpotlight || r.spotlight ||
    r.planType === 'SPOTLIGHT' || r.promotionType === 'SPOTLIGHT' || r.promotionType === 'SPOTLIGHT_CAT' ||
    (exp > 0 && exp > Date.now())
  );
}

/* -------------------------------------------------------------------------- */
/* Overlay badge (image overlay — top-right corner of card thumbnail)         */
/*                                                                             */
/* NOTE: This is distinct from profile/StatusBadge.tsx (listing lifecycle     */
/* status text indicator) and CreditPackFormatters.tsx (credit pack status).  */
/* These three serve different domains and must NOT be consolidated.           */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Compact Status Chip for Condition (Power On / Power Off)                   */
/*                                                                             */
/* Uses a lightweight CSS dot + label indicator to save ~30px horizontal      */
/* width over a bulky pill badge, leaving room for price & location.           */
/* -------------------------------------------------------------------------- */
export function getConditionBadge(
  input: string | AdCardData | undefined,
  className?: string
): ReactNode | null {
  let condition: "power_on" | "power_off" | undefined;

  if (typeof input === "string") {
    const norm = input.toLowerCase().trim().replace(/[\s_-]+/g, "_");
    if (norm.includes("power_on") || norm.includes("powers_on") || norm === "working") {
      condition = "power_on";
    } else if (norm.includes("power_off") || norm.includes("powers_off") || norm === "dead") {
      condition = "power_off";
    }
  } else if (input && typeof input === "object") {
    condition = resolveDeviceCondition(input);
  }

  if (!condition) return null;

  const isPowerOn = condition === "power_on";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-tiny font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-md border select-none shrink-0",
        isPowerOn
          ? "bg-primary/10 text-primary border-primary/20"
          : "bg-destructive/10 text-destructive border-destructive/20",
        className
      )}
      aria-label={`Condition: ${isPowerOn ? "Power On" : "Power Off"}`}
    >
      {isPowerOn ? (
        <>
          <Zap className="size-3 text-primary fill-primary shrink-0" aria-hidden="true" />
          <span>ON</span>
        </>
      ) : (
        <>
          <Power className="size-3 text-destructive shrink-0" aria-hidden="true" />
          <span>OFF</span>
        </>
      )}
    </span>
  );
}
