"use client";

import { toSafeImageSrc } from "@/lib/image/imageUrl";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import type { AdData } from "@/types/home";
import type { UiAd } from "@/lib/mappers";
import type { Ad } from "@/schemas/ad.schema";

/* -------------------------------------------------------------------------- */
/* Core types                                                                  */
/* -------------------------------------------------------------------------- */
export type AdCardData = AdData | UiAd | Ad;

export function toAdRecord(ad: AdCardData): Record<string, unknown> {
  return ad as Record<string, unknown>;
}

function resolveAdImageUrl(adRecord: Record<string, unknown>): string {
  const candidateImage =
    (typeof adRecord.image === "string" ? adRecord.image : undefined) ||
    (Array.isArray(adRecord.images) && typeof adRecord.images[0] === "string"
      ? adRecord.images[0]
      : undefined);

  return toSafeImageSrc(candidateImage ?? adRecord.primaryImage, "");
}

export function resolveAdId(adRecord: Record<string, unknown>): string {
  return String(adRecord.id || adRecord._id || "");
}

export function getAdCardBase(ad: AdCardData, explicitHref?: string) {
  const adRecord = toAdRecord(ad);
  const adId = resolveAdId(adRecord);

  // Compute canonical listing detail route if explicit href is not passed
  const resolvedHref =
    explicitHref ||
    (adId
      ? buildPublicListingDetailRoute({
          id: adId,
          listingType: typeof adRecord.listingType === "string" ? adRecord.listingType : undefined,
          seoSlug: typeof adRecord.seoSlug === "string" ? adRecord.seoSlug : undefined,
          title: typeof adRecord.title === "string" ? adRecord.title : undefined,
        })
      : undefined);

  return {
    adRecord,
    href: resolvedHref,
    imageUrl: resolveAdImageUrl(adRecord),
    adId,
  };
}
