"use client";

import { memo } from "react";
import { gridCardLayout } from "./AdCardSkeleton";
import { CardContent } from "@esparex/ui";
import { AdCardCover, AdCardMeta, AdCardActions, AdCardShell } from "./primitives";
import { cn } from "@/lib/utils";
import {
  type AdCardData,
  getAdCardBase,
} from "./shared";

interface AdCardGridProps {
  ad: AdCardData;
  isSaved?: boolean;
  expired?: boolean;
  navigationDisabled?: boolean;
  /**
   * IMPORTANT: Stabilize with useCallback at the call site.
   */
  onToggleSave?: (adId: string | number, e: React.MouseEvent) => void;
  onClick?: () => void;
  showBusinessBadge?: boolean;
  priority?: boolean;
  sizes?: string;
  href?: string;
  className?: string;
  savePending?: boolean;
}

export const AdCardGrid = memo(function AdCardGrid({
  ad,
  isSaved,
  expired = false,
  navigationDisabled,
  onToggleSave,
  onClick,
  showBusinessBadge = true,
  priority = false,
  sizes,
  href,
  className,
  savePending,
}: AdCardGridProps) {
  const { href: resolvedHref, imageUrl, adId } = getAdCardBase(ad, href);

  return (
    <AdCardShell ad={ad} className={cn("flex h-full flex-col gap-0", className)}>
      {/* Image section — AdCardCover handles promotion + verified badges internally */}
      <AdCardCover
        ad={ad}
        expired={expired}
        imageUrl={imageUrl}
        priority={priority}
        showBusinessBadge={showBusinessBadge}
        sizes={sizes}
        className={gridCardLayout.cover}
      />

      <CardContent className={gridCardLayout.content}>
        <AdCardMeta ad={ad} {...(expired || navigationDisabled ? {} : { href: resolvedHref, onClick })} variant="default" />
      </CardContent>
      <AdCardActions
        adId={adId}
        isSaved={isSaved}
        pending={savePending}
        onToggleSave={onToggleSave}
        className="absolute top-0.5 right-0.5 sm:top-1 sm:right-1 bg-transparent hover:bg-transparent shadow-none backdrop-blur-none [&_svg]:size-8 [&_svg]:rounded-full [&_svg]:bg-card [&_svg]:p-1.5 [&_svg]:shadow-sm"
      />
    </AdCardShell>
  );
});

AdCardGrid.displayName = "AdCardGrid";
