"use client";

import { memo } from "react";
import { Image as ImageIcon } from "@esparex/ui";
import { SafeImage } from "@/components/common/SafeImage";
import { cn } from "@/lib/utils";
import { getPlanBadge, ListingTypeBadge, type AdCardData } from "../shared";

interface AdCardCoverProps {
  ad: AdCardData;
  imageUrl?: string;
  priority?: boolean;
  className?: string;
  showBusinessBadge?: boolean;
  customStatus?: React.ReactNode;
  children?: React.ReactNode;
}

export const AdCardCover = memo(function AdCardCover({
  ad,
  imageUrl,
  priority = false,
  className,
  showBusinessBadge: _showBusinessBadge = true,
  customStatus,
  children,
}: AdCardCoverProps) {
  const adRecord = ad as Record<string, unknown>;
  const status =
    typeof adRecord?.status === "string" ? adRecord.status.toLowerCase() : "";
  const isSold =
    status === "sold" ||
    (typeof customStatus === "string" &&
      customStatus.toLowerCase().includes("sold"));

  // Resolve promotion badge once — hide on sold items per business rules
  const planBadge = isSold ? null : getPlanBadge(ad);

  return (
    <div className={cn("relative overflow-hidden bg-muted/20", className)}>
      {/* Image */}
      {imageUrl ? (
        <SafeImage
          src={imageUrl}
          alt={ad.title}
          fill
          priority={priority}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={cn(
            "object-cover transition-transform duration-300 group-hover:scale-105",
            isSold ? "opacity-60" : ""
          )}
        />
      ) : (
        /* Empty / error state */
        <div
          className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center gap-1.5 text-foreground-subtle/40">
            <ImageIcon className="size-7" strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>
      )}

      {/* Top-Left Overlay Badge (Spotlight / Custom Status) */}
      {(planBadge || customStatus) && (
        <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 z-10 flex flex-wrap items-center gap-1 pointer-events-none">
          {planBadge}
          {customStatus}
        </div>
      )}

      {/* Bottom-Left Overlay Badge (Listing Type: Ad / Service / Parts) */}
      <div className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 z-10 flex items-center pointer-events-none">
        <ListingTypeBadge ad={ad} />
      </div>

      {children}
    </div>
  );
});

AdCardCover.displayName = "AdCardCover";
