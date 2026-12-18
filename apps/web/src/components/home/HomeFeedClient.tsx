"use client";
import { Fragment, startTransition } from "react";
import { Button, Loader2, PackageOpen, cn } from "@esparex/ui";
import { AdCardGrid, AdCardSkeleton } from "@/components/user/ad-card";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import { HomePromoAdCard } from "./HomePromoAdCard";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { ListingTypeTabs } from "@/components/user/ListingTypeTabs";
import { HOME_FEED_PAGE_SIZE, useHomeFeedClientModel } from './useHomeFeedClientModel';

function FeedSkeletonGrid() {
    return (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:gap-3.5 lg:grid-cols-4">
            {Array.from({ length: HOME_FEED_PAGE_SIZE }).map((_, index) => (
                <AdCardSkeleton key={index} />
            ))}
        </div>
    );
}

function FeedErrorState({ onRetry }: { onRetry: () => void }) {
    return (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-6 text-center">
            <p className="text-caption text-destructive mb-3">
                Failed to load listings. Please try again.
            </p>
            <Button variant="outline" onClick={onRetry}>
                Retry
            </Button>
        </div>
    );
}

function FeedEmptyState({ selectedType }: { selectedType?: PublicBrowseType }) {
    const typeLabel =
        selectedType === "service"
            ? "services"
            : selectedType === "spare_part"
            ? "spare parts"
            : selectedType === "ad"
            ? "devices"
            : "listings";
    return (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
            <PackageOpen className="mx-auto h-9 w-9 text-foreground-secondary" />
            <p className="mt-2 text-caption font-medium text-foreground-secondary">
                No {typeLabel} available right now.
            </p>
        </div>
    );
}

/**
 * HomeFeedClient - Handles state and rendering for the home marketplace feed across listing types.
 * Preserves the current grid across location updates; new results replace it only when ready.
 */
export function HomeFeedClient(...args: Parameters<typeof useHomeFeedClientModel>) {
    const homeFeedClientModelState = useHomeFeedClientModel(...args);
    const {
        setCursor, nextCursor, selectedType, setSelectedType, isLoading, isFetching, isError, refetch,
        displayedAds, canLoadMore,
    } = homeFeedClientModelState;

    return (
        <section
            role="region"
            aria-label="Explore Marketplace"
            aria-labelledby="home-feed-heading"
            className="pt-2 pb-8 md:pt-3 md:pb-12"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-4 space-y-3">
                    <h2
                        id="home-feed-heading"
                        className="text-body sm:text-body-lg md:text-h4 font-bold text-foreground tracking-tight"
                    >
                        Explore Marketplace
                    </h2>
                    <ListingTypeTabs
                        activeType={selectedType}
                        onTypeChange={setSelectedType}
                    />
                    {isFetching && displayedAds.length > 0 && (
                        <p role="status" className="text-tiny text-foreground-secondary">Updating listings…</p>
                    )}
                </div>

                {(isLoading || isFetching) && displayedAds.length === 0 && <FeedSkeletonGrid />}

                {isError && displayedAds.length === 0 && <FeedErrorState onRetry={() => refetch()} />}
                {!isLoading && !isFetching && !isError && displayedAds.length === 0 && <FeedEmptyState selectedType={selectedType} />}

                {displayedAds.length > 0 && (
                    <>
                        <div aria-busy={isFetching} className={cn("grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:gap-3.5 lg:grid-cols-4 transition-opacity duration-200", isFetching && "opacity-80")}>
                            {displayedAds.map((ad, index) => (
                                <Fragment key={ad.id}>
                                    <AdCardGrid
                                        ad={ad}
                                        href={buildPublicListingDetailRoute({
                                            id: ad.id,
                                            listingType: ad.listingType,
                                            title: ad.title,
                                            seoSlug: ad.seoSlug,
                                        })}
                                        priority={index < 4}
                                    />
                                    {index === 2 && <HomePromoAdCard key="home-promo-card" />}
                                </Fragment>
                            ))}
                            {displayedAds.length < 3 && <HomePromoAdCard key="home-promo-card" />}
                        </div>

                        {canLoadMore && (
                            <div className="mt-6 md:mt-10 flex justify-center px-4 sm:px-0">
                                <Button
                                    variant="outline"
                                    size="lg"
                                    onClick={() => {
                                        if (!nextCursor?.createdAt) return;
                                        startTransition(() => {
                                            setCursor(nextCursor);
                                        });
                                    }}
                                    disabled={isFetching}
                                    aria-label="Load more listings"
                                    aria-busy={isFetching}
                                    className="w-full sm:w-auto min-w-[220px] rounded-full border-2 border-border-hover hover:border-primary hover:bg-primary/5 text-foreground font-semibold shadow-sm hover:shadow-sm transition-all duration-200 active:scale-95 cursor-pointer"
                                >
                                    {isFetching ? (
                                        <>
                                            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                                            <span>Loading more listings...</span>
                                        </>
                                    ) : (
                                        "Load More"
                                    )}
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}
