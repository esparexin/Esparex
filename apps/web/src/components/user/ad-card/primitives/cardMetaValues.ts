"use client";
import { getListingPricePresentation, formatShortRelativeTime } from "@/lib/formatters";
import { resolveListingLocationLabel, resolveListingTypeBadge } from "@/lib/listings/listingPresentation";
import { type AdCardData, getConditionBadge, resolveDeviceCondition } from "../shared";
import { type AdCardMetaProps } from './adCardMetaTypes';

export function resolveCardMeta(ad: AdCardData, variant: AdCardMetaProps["variant"]) {
  const adRecord = ad as Record<string, unknown>;

  const rawViews = adRecord.views;
  const dashboardViews =
    typeof rawViews === "number"
      ? rawViews
      : rawViews && typeof rawViews === "object" && "total" in rawViews && typeof (rawViews as { total?: unknown }).total === "number"
        ? (rawViews as { total: number }).total
        : 0;

  const isDashboard = variant === "dashboard";
  const isList = variant === "list";
  const locationLabel = resolveListingLocationLabel(ad.location, "brief", "");

  const gridType = variant === "default" ? resolveListingTypeBadge(adRecord) : null;
  const condition = variant === "default" && (!adRecord.listingType || adRecord.listingType === "ad")
    ? resolveDeviceCondition(ad)
    : undefined;
  const conditionBadge = condition ? getConditionBadge(condition, condition === "power_on" ? "sr-only" : undefined) : null;

  const priceDisplay = getListingPricePresentation(ad).label;
  const postedDate =
    "publishedAt" in ad && typeof ad.publishedAt === "string" && ad.publishedAt
      ? formatShortRelativeTime(ad.publishedAt)
      : "createdAt" in ad && ad.createdAt
        ? formatShortRelativeTime(ad.createdAt as string)
        : "Just now";

  return { dashboardViews, isDashboard, isList, locationLabel, typeLabel: gridType?.label, conditionBadge, powerOff: condition === "power_off", priceDisplay, postedDate };
}
