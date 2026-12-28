"use client";
import { useLayoutEffect, useRef } from "react";
import { LISTING_STATUS } from "@esparex/contracts";
import { AdCardGrid } from "../../ad-card";
import { gridCardLayout } from "../../ad-card/AdCardSkeleton";
import { BrowseGridSkeleton } from "../../BrowseGridSkeleton";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { Button, EmptyState, Heart } from "@esparex/ui";
import { useSavedAdsTabModel } from './useSavedAdsTabModel';

export function SavedAdsTab(...args: Parameters<typeof useSavedAdsTabModel>) {
  const { navigateTo, savedAds, isLoading, isError, isFetching, refetch, removingId, handleUnsave, message } = useSavedAdsTabModel(...args);

  const region = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<{ index: number; trigger: Element } | null>(null);

  useLayoutEffect(() => {
    const pending = pendingFocus.current;
    if (!pending || pending.trigger.isConnected) return;
    pendingFocus.current = null;
    if (document.activeElement !== document.body) return;
    const actions = region.current?.querySelectorAll("button");
    if (actions?.length) actions[Math.min(pending.index, actions.length - 1)]?.focus();
  }, [savedAds]);

  if (isLoading) return <BrowseGridSkeleton className={gridCardLayout.grid} />;

  if (isError) {
    return (
      <EmptyState variant="simple" role="alert" title="Couldn’t load saved ads"
        description="Check your connection and try again."
        action={<Button type="button" disabled={isFetching} onClick={() => void refetch()} className="min-h-11">Retry</Button>} />
    );
  }

  return (
    <div ref={region} className="w-full">
      <span className="sr-only" role="status">{message}</span>
      {/* Empty State */}
      {savedAds.length === 0 ? (
        <EmptyState variant="simple"
          icon={Heart}
          title="No saved ads yet"
          description="Tap the heart on a listing to save it here."
          action={
            <Button
              type="button"
              onClick={() => navigateTo("browse")}
              className="min-h-11 px-6"
            >
              Explore Marketplace
            </Button>
          }
        />
      ) : (
        <div className={gridCardLayout.grid}>
          {savedAds.map((ad, index) => (
            <AdCardGrid
              key={ad.id}
              ad={ad}
              isSaved
              navigationDisabled={isFetching}
              expired={ad.status === LISTING_STATUS.EXPIRED}
              showBusinessBadge={false}
              savePending={removingId === String(ad.id)}
              href={buildPublicListingDetailRoute({
                id: ad.id, listingType: ad.listingType, slug: typeof ad.slug === "string" ? ad.slug : undefined, title: ad.title,
              })}
              onToggleSave={(id, event) => {
                pendingFocus.current = { index, trigger: event.currentTarget };
                void handleUnsave(id, event);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
