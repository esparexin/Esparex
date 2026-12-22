"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";

import { memo } from "react";
import { Button, Heart } from "@esparex/ui";
import { haptics } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { useFavoriteAd } from "@/hooks/listings/useFavoriteAd";

interface AdCardActionsProps {
  adId: string | number;
  isSaved?: boolean;
  pending?: boolean;
  onToggleSave?: (adId: string | number, e: React.MouseEvent) => void;
  className?: string;
}

export const AdCardActions = memo(function AdCardActions({
  adId,
  isSaved: propIsSaved,
  pending,
  onToggleSave: propOnToggleSave,
  className,
}: AdCardActionsProps) {
  const { isSaved, toggleSave, isLoading } = useFavoriteAd(adId, propIsSaved);

  const busy = pending || (!propOnToggleSave && isLoading);

  return (
    <Button
      type="button"
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      size="icon"
      variant="secondary"
      className={cn(
        "touch-manipulation rounded-full shadow-sm z-20 bg-background/80 hover:bg-background backdrop-blur-sm before:pointer-events-none",
        className
      )}
      onClick={(e) => {
        if (busy) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        focusSheetTrigger(e);
        if (!propOnToggleSave) {
          void toggleSave(adId, e);
          return;
        }
        e.stopPropagation();
        e.preventDefault();
        haptics.toggle();
        propOnToggleSave(adId, e);
      }}
      aria-label={isSaved ? "Remove from favorites" : "Add to favorites"}
    >
      <Heart className={cn("size-[theme(spacing[3.5])] sm:h-4 sm:w-4 transition-colors", isSaved ? "fill-destructive text-destructive" : "text-muted-foreground")} />
    </Button>
  );
});

AdCardActions.displayName = "AdCardActions";
