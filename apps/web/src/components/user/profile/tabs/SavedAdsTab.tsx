"use client";
import { useLayoutEffect, useRef } from "react";
import { AdCardGrid } from "../../ad-card";
import { gridCardLayout } from "../../ad-card/AdCardSkeleton";
import { BrowseGridSkeleton } from "../../BrowseGridSkeleton";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { Button, Card, EmptyState, Heart } from "@esparex/ui";
import { useSavedAdsTabModel } from './useSavedAdsTabModel';

export function SavedAdsTab(...args: Parameters<typeof useSavedAdsTabModel>) {
  const { navigateTo, savedAds, isLoading, isError, removingId, handleUnsave, message } = useSavedAdsTabModel(...args);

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
      <Card className="rounded-2xl border border-destructive/20 bg-destructive/10 p-6 text-center shadow-sm">
        <p className="text-body font-semibold text-destructive">Failed to load saved ads</p>
        <p className="text-caption text-destructive/80 mt-1">Please try refreshing the page.</p>
      </Card>
    );
  }

  return (
    <div ref={region} className="w-full">
      <span className="sr-only" role="status">{message}</span>
      {/* Empty State */}
      {savedAds.length === 0 ? (
        <Card className="rounded-2xl border border-border/80 bg-card shadow-sm">
          <EmptyState
            icon={Heart}
            title="No saved ads yet"
            description="Ads you bookmark while browsing will appear here."
            action={
              <Button
                type="button"
                onClick={() => navigateTo("browse")}
                className="h-11 rounded-xl px-6 font-semibold text-body shadow-sm cursor-pointer"
              >
                Explore Marketplace
              </Button>
            }
          />
        </Card>
      ) : (
        <div className={gridCardLayout.grid}>
          {savedAds.map((ad, index) => (
            <AdCardGrid
              key={ad.id}
              ad={ad}
              isSaved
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
