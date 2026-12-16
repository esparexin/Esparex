"use client";
import { formatPrice, formatShortRelativeTime } from "@/lib/formatters";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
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
  const locationLabel = resolveListingLocationLabel(ad.location, "brief");

  /* ── Price display & Type guards ───────────────────────────────── */
  const isService = typeof adRecord.listingType === "string" && adRecord.listingType === "service";
  const isDevice = adRecord.listingType === "ad" || (!adRecord.listingType && Boolean(resolveDeviceCondition(ad)));
  const conditionBadge = isDevice ? getConditionBadge(ad) : null;

  const priceDisplay = (() => {
    if (isService && (adRecord.priceMin || adRecord.priceMax)) {
      if (adRecord.priceMin && adRecord.priceMax)
        return `${formatPrice(adRecord.priceMin as number)} – ${formatPrice(adRecord.priceMax as number)}`;
      if (adRecord.priceMin) return `From ${formatPrice(adRecord.priceMin as number)}`;
      return formatPrice(adRecord.priceMax as number);
    }
    return ad.price === 0 || ad.price === undefined ? "Free" : formatPrice(ad.price);
  })();

  const postedDate =
    "publishedAt" in ad && typeof ad.publishedAt === "string" && ad.publishedAt
      ? formatShortRelativeTime(ad.publishedAt)
      : "createdAt" in ad && ad.createdAt
        ? formatShortRelativeTime(ad.createdAt as string)
        : "Just now";

  return { dashboardViews, isDashboard, isList, locationLabel, conditionBadge, priceDisplay, postedDate };
}
