"use client";
import { useRouter } from "next/navigation";
import { toSafeImageSrc } from "@/lib/image/imageUrl";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import type { AdData } from "@/types/home";
import type { UiAd } from "@/lib/mappers";
import type { Ad } from "@/schemas/ad.schema";

/* -------------------------------------------------------------------------- */
/* Core types                                                                  */
/* -------------------------------------------------------------------------- */
export type AdCardData = AdData | UiAd | Ad;

export interface UseAdCardNavigationOptions {
  href?: string;
  onClick?: () => void;
  disableDeclarativeLink?: boolean;
}

export interface UseAdCardBaseOptions extends UseAdCardNavigationOptions {
  ad: AdCardData;
}

/* -------------------------------------------------------------------------- */
/* Navigation helpers                                                          */
/* -------------------------------------------------------------------------- */
export type AdCardClickEvent =
  | React.MouseEvent
  | { target?: EventTarget | null; currentTarget?: EventTarget | null };

export type AdCardKeyboardEvent =
  | React.KeyboardEvent
  | { key: string; target?: EventTarget | null; currentTarget?: EventTarget | null; preventDefault?: () => void };

export function useAdCardNavigation({
  href,
  onClick,
  disableDeclarativeLink = false,
}: UseAdCardNavigationOptions) {
  const router = useRouter();
  const useDeclarativeLink = Boolean(href && !onClick && !disableDeclarativeLink);

  const handleCardClick = (e?: AdCardClickEvent) => {
    // If the click originated from a descendant interactive element (button, link, input), let it handle its own event
    const target = e?.target as HTMLElement | undefined;
    const currentTarget = e?.currentTarget as HTMLElement | undefined;
    const interactive = target?.closest?.("button, [role='button'], a, input, select, textarea");
    if (interactive && interactive !== currentTarget) {
      return;
    }
    if (onClick) {
      onClick();
      return;
    }
    if (href) {
      void router.push(href);
    }
  };

  const handleKeyDown = (e: AdCardKeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      const target = e.target as HTMLElement | undefined;
      const currentTarget = e.currentTarget as HTMLElement | undefined;
      const interactive = target?.closest?.("button, [role='button'], a, input, select, textarea");
      if (interactive && interactive !== currentTarget) {
        return;
      }
      e.preventDefault?.();
      handleCardClick();
    }
  };

  return { useDeclarativeLink, handleCardClick, handleKeyDown };
}

export function toAdRecord(ad: AdCardData): Record<string, unknown> {
  return ad as Record<string, unknown>;
}

function resolveAdImageUrl(adRecord: Record<string, unknown>): string {
  const candidateImage =
    (typeof adRecord.image === "string" ? adRecord.image : undefined) ||
    (Array.isArray(adRecord.images) && typeof adRecord.images[0] === "string"
      ? adRecord.images[0]
      : undefined);

  return toSafeImageSrc(candidateImage, "");
}

export function resolveAdId(adRecord: Record<string, unknown>): string {
  return String(adRecord.id || adRecord._id || "");
}

export function useAdCardBase({
  ad,
  href: explicitHref,
  onClick,
  disableDeclarativeLink = false,
}: UseAdCardBaseOptions) {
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

  const { useDeclarativeLink, handleCardClick, handleKeyDown } = useAdCardNavigation({
    href: resolvedHref,
    onClick,
    disableDeclarativeLink,
  });

  return {
    adRecord,
    href: resolvedHref,
    imageUrl: resolveAdImageUrl(adRecord),
    adId,
    useDeclarativeLink,
    handleCardClick,
    handleKeyDown,
  };
}
