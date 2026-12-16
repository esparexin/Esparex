"use client";
import type { ReactNode } from "react";
import { Zap, Badge } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { resolveListingTypeBadge } from "@/lib/listings/listingPresentation";
import { type AdCardData, toAdRecord } from './useAdCardBase';
import { isSpotlightAd, BADGE_BASE } from './AdCardBadges';

export { type AdCardData, type UseAdCardNavigationOptions, type UseAdCardBaseOptions, type AdCardClickEvent, type AdCardKeyboardEvent, useAdCardNavigation, resolveAdId, useAdCardBase } from './useAdCardBase';
export { resolveDeviceCondition, isSpotlightAd, getConditionBadge } from './AdCardBadges';
/* -------------------------------------------------------------------------- */
/* Listing type badge (Ad, Service, Parts)                                   */
/* -------------------------------------------------------------------------- */
export function ListingTypeBadge({
  ad,
  className,
}: {
  ad: AdCardData;
  className?: string;
}): ReactNode | null {
  const adRecord = toAdRecord(ad);
  const typeBadge = resolveListingTypeBadge(adRecord);
  if (!typeBadge) {
    return null;
  }

  return (
    <Badge
      className={cn(
        "border text-tiny font-bold px-1.5 h-[18px] rounded-md uppercase tracking-wide flex items-center shadow-sm select-none backdrop-blur-xs",
        typeBadge.className,
        className
      )}
      aria-label={`Listing type: ${typeBadge.label}`}
    >
      <span>{typeBadge.label}</span>
    </Badge>
  );
}

/**
 * Determines whether a category pill should be displayed on a listing card.
 * Prevents redundant/duplicate badges when the category matches the listing type badge
 * (e.g. Service badge on thumbnail + duplicate "SERVICE" pill below), or is a generic fallback.
 */
export function shouldDisplayCategoryBadge(
  categoryLabel: string | null | undefined,
  ad: AdCardData
): boolean {
  if (!categoryLabel) return false;

  const normalized = categoryLabel.trim().toLowerCase();
  if (normalized === "general" || normalized === "category" || normalized === "") {
    return false;
  }

  const adRecord = toAdRecord(ad);
  const typeBadge = resolveListingTypeBadge(adRecord);
  const typeLabel = (typeBadge?.label || "").trim().toLowerCase();
  const rawType = (
    typeof adRecord.listingType === "string" ? adRecord.listingType : ""
  ).trim().toLowerCase();

  // If the category label directly matches the listing type badge or listingType property
  if (normalized === typeLabel || normalized === rawType) {
    return false;
  }

  // Handle service plural/singular variations (e.g. "service", "services", "repair services")
  if (
    (typeLabel === "service" || rawType === "service") &&
    (normalized === "service" ||
      normalized === "services" ||
      normalized === "repair services" ||
      normalized === "repair service")
  ) {
    return false;
  }

  // Handle parts variations (e.g. "parts", "spare part", "spare parts", "spare_part", "spare_parts")
  if (
    (typeLabel === "parts" || rawType === "spare_part" || rawType === "spare-part") &&
    (normalized === "parts" ||
      normalized === "part" ||
      normalized === "spare part" ||
      normalized === "spare parts" ||
      normalized === "spare_part" ||
      normalized === "spare_parts")
  ) {
    return false;
  }

  // Handle device / ad variations (e.g. "device", "devices", "ad", "ads")
  if (
    (typeLabel === "device" || typeLabel === "ad" || rawType === "ad" || rawType === "device") &&
    (normalized === "device" || normalized === "devices" || normalized === "ad" || normalized === "ads")
  ) {
    return false;
  }

  return true;
}

export function getPlanBadge(
  ad: AdCardData,
  className?: string
): ReactNode | null {
  if (!isSpotlightAd(ad)) {
    return null;
  }

  const merged = cn(BADGE_BASE, className);

  return (
    <Badge
      className={cn("bg-warning text-warning-foreground font-bold shadow-sm border border-warning/30", merged)}
      aria-label="Spotlight listing"
    >
      <Zap className="size-[theme(spacing[2.5])]" aria-hidden="true" />
      Spotlight
    </Badge>
  );
}
