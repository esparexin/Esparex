"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";

import { memo } from "react";
import { Button, Heart, RefreshCw } from "@esparex/ui";
import { haptics } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { useFavoriteAd, type FavoriteStatus } from "@/hooks/listings/useFavoriteAd";

interface FavoriteButtonProps {
  status: FavoriteStatus;
  pending?: boolean;
  className?: string;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  detail?: boolean;
}

export function FavoriteButton({ status, pending, className, onClick, detail }: FavoriteButtonProps) {
  const busy = pending || status === "loading";
  const label = status === "loading" ? "Loading favorites"
    : status === "unavailable" ? "Retry loading favorites"
    : detail ? (status ? "Remove from saved ads" : "Save this listing")
    : status ? "Remove from favorites" : "Add to favorites";

  return (
    <Button type="button" size="icon" variant="secondary" className={className}
      aria-label={label} aria-disabled={busy || undefined} aria-busy={busy || undefined}
      onClick={event => {
        if (!busy) return onClick(event);
        event.stopPropagation();
        event.preventDefault();
      }}>
      {typeof status === "boolean" ? (
        <Heart className={cn(detail ? "size-4" : "size-[theme(spacing[3.5])] sm:size-4", "transition-colors",
          status ? "fill-destructive text-destructive" : detail ? "text-foreground" : "text-muted-foreground")} />
      ) : <RefreshCw className={cn("size-4", busy && "motion-safe:animate-spin")} />}
    </Button>
  );
}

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
    <FavoriteButton
      status={isSaved}
      pending={busy}
      className={cn(
        "touch-manipulation rounded-full shadow-sm z-20 bg-background/80 hover:bg-background backdrop-blur-sm before:pointer-events-none",
        className
      )}
      onClick={(e) => {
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
    />
  );
});

AdCardActions.displayName = "AdCardActions";
