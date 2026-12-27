"use client";

import { LIST_IMAGE_SIZES } from "@/lib/imageSizes";
import { memo } from "react";
import { CardContent } from "@esparex/ui";
import { resolveListingCategoryLabel } from "@/lib/listings/listingPresentation";
import { AdCardShell, AdCardCover, AdCardMeta, AdCardActions } from "./primitives";
import { cn } from "@/lib/utils";
import {
  type AdCardData,
  getAdCardBase,
  getConditionBadge,
  isSpotlightAd,
  ListingTypeBadge,
  shouldDisplayCategoryBadge,
} from "./shared";

export interface AdCardListProps {
  ad: AdCardData;
  isSaved?: boolean;
  /**
   * IMPORTANT: Stabilize with useCallback at the call site.
   */
  onToggleSave?: (adId: string | number, e: React.MouseEvent) => void;
  onClick?: () => void;
  href?: string;
  priority?: boolean;
  className?: string;
}

export const AdCardList = memo(function AdCardList({
  ad,
  isSaved = false,
  onToggleSave,
  onClick,
  href,
  priority = false,
  className,
}: AdCardListProps) {
  const { href: resolvedHref, imageUrl, adId } = getAdCardBase(ad, href);

  const categoryLabel = resolveListingCategoryLabel(ad, "General");
  const conditionBadge = getConditionBadge(ad);
  const showCategoryBadge = shouldDisplayCategoryBadge(categoryLabel, ad);

  return (
    <AdCardShell
      ad={ad}
      className={cn(
        "border border-border rounded-xl bg-card text-card-foreground shadow-none transition-colors hover:border-border-hover",
        isSpotlightAd(ad) ? "ring-1 ring-warning" : "",
        className
      )}
    >
      <CardContent className="p-2.5 sm:p-3.5">
        <div className="flex min-w-0 flex-wrap items-start gap-2.5 sm:gap-4">
          <AdCardCover
            ad={ad}
            imageUrl={imageUrl}
            sizes={LIST_IMAGE_SIZES}
            priority={priority}
            showBusinessBadge={false}
            className="h-28 w-24 sm:w-32 shrink-0 rounded-xl"
          />

          {/* List View Content */}
          <div className="flex min-w-0 grow basis-36 flex-col justify-between py-0.5 min-h-[5.5rem] sm:min-h-[6.5rem]">
            <div className="flex min-w-0 items-start justify-between gap-1">
              <div className="min-w-0 flex-1">
                <AdCardMeta ad={ad} href={resolvedHref} onClick={onClick} variant="list" />
              </div>
              <div className="relative z-20 shrink-0">
                <AdCardActions
                  adId={adId}
                  isSaved={isSaved}
                  onToggleSave={onToggleSave}
                  className="static -mt-0.5 -mr-0.5 shadow-none bg-transparent hover:bg-muted/40"
                />
              </div>
            </div>

            <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-2">
              <ListingTypeBadge ad={ad} />
              {showCategoryBadge && (
                <span className="rounded-full bg-muted px-2 py-0.5 text-tiny font-normal text-foreground-secondary uppercase tracking-wide">
                  {categoryLabel}
                </span>
              )}
              {conditionBadge}
            </div>
          </div>
        </div>
      </CardContent>
    </AdCardShell>
  );
});

AdCardList.displayName = "AdCardList";
