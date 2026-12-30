"use client";

import { GRID_IMAGE_SIZES } from "@/lib/imageSizes";
import { memo } from "react";
import { Badge, Image as ImageIcon, StatusChip } from "@esparex/ui";
import { LISTING_STATUS } from "@esparex/contracts";
import { SafeImage } from "@/components/common/SafeImage";
import { cn } from "@/lib/utils";
import { LISTING_LABEL } from "../AdCardBadges";
import { getPlanBadge, type AdCardData } from "../shared";

interface AdCardCoverProps {
  ad: AdCardData;
  imageUrl?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  showBusinessBadge?: boolean;
  customStatus?: React.ReactNode;
  expired?: boolean;
  children?: React.ReactNode;
}

export const AdCardCover = memo(function AdCardCover({
  ad,
  imageUrl,
  sizes = GRID_IMAGE_SIZES,
  priority = false,
  className,
  showBusinessBadge = true,
  customStatus,
  expired,
  children,
}: AdCardCoverProps) {
  const adRecord = ad as Record<string, unknown>;
  const status =
    typeof adRecord?.status === "string" ? adRecord.status.toLowerCase() : "";
  const isSold =
    status === "sold" ||
    (typeof customStatus === "string" &&
      customStatus.toLowerCase().includes("sold"));

  const planBadge = isSold || expired ? null : getPlanBadge(ad);
  const lifecycle = expired
    ? <StatusChip status={LISTING_STATUS.EXPIRED} className="rounded-md bg-card px-2 py-1" />
    : customStatus;

  return (
    <div className={cn("relative overflow-hidden bg-muted/50", className)}>
      {/* Image */}
      {imageUrl ? (
        <SafeImage
          src={imageUrl}
          alt={ad.title}
          fill
          priority={priority}
          sizes={sizes}
          className={cn(
            "object-contain object-center",
            isSold || expired ? "opacity-60" : ""
          )}
        />
      ) : (
        /* Empty / error state */
        <div
          className="w-full h-full flex items-center justify-center bg-muted"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-1.5 text-foreground-secondary">
            <ImageIcon className="size-7" strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Top-Left Overlay Badge (Spotlight / Custom Status) */}
      {(planBadge || lifecycle) && (
        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 flex flex-wrap items-center gap-1 pointer-events-none">
          {planBadge}
          {lifecycle}
        </div>
      )}

      {showBusinessBadge && (adRecord.isBusiness === true || adRecord.verified === true) && (
        <Badge
          className={cn(LISTING_LABEL,
            "absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 z-10 pointer-events-none bg-primary text-primary-foreground border-primary/20"
          )}
          aria-label={adRecord.isBusiness ? "Business Seller" : "Verified Seller"}
        >{adRecord.isBusiness ? "Business" : "Verified"}</Badge>
      )}

      {children}
    </div>
  );
});

AdCardCover.displayName = "AdCardCover";
