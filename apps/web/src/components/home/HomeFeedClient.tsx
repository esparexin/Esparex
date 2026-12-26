"use client";
import { startTransition, useLayoutEffect, useRef, useState } from "react";
import { Button, Loader2, cn } from "@esparex/ui";
import { AdCardGrid } from "@/components/user/ad-card";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { gridCardLayout } from "@/components/user/ad-card/AdCardSkeleton";
import { ListingTypeTabs } from "@/components/user/ListingTypeTabs";
import { useHomeFeedClientModel } from './useHomeFeedClientModel';
import { FeedSkeletonGrid, FeedErrorState, FeedEmptyState } from "./HomeFeedStates";
export function HomeFeedClient(...args: Parameters<typeof useHomeFeedClientModel>) {
    const homeFeedClientModelState = useHomeFeedClientModel(...args);
    const {
        setCursor, nextCursor, selectedType, setSelectedType, isPlaceholderData, isLoading, isFetching, isError, refetch,
        displayedAds, canLoadMore, refreshingEmptyPage,
    } = homeFeedClientModelState;
    const feed = useRef<HTMLElement>(null);
    const [reserveFeedHeight, setReserveFeedHeight] = useState(false);
    const results = useRef<HTMLDivElement>(null);
    const loadingGrid = !isError && (isLoading || (isFetching && !refreshingEmptyPage)) && displayedAds.length === 0;
    const pendingTab = loadingGrid && isPlaceholderData;

    useLayoutEffect(() => {
        const box = results.current;
        if (!box || !box.style.minHeight) return;
        let offset = window.scrollY;
        let minimum = parseFloat(box.style.minHeight);
        const release = () => {
            box.style.removeProperty("min-height");
            window.removeEventListener("scroll", onReturn);
            window.removeEventListener("resize", onResize);
            delete box.dataset.scrollReserve;
        };
        // Safari toolbar motion changes height repeatedly during a swipe.
        const width = document.documentElement.clientWidth;
        const onResize = () => {
            if (document.documentElement.clientWidth !== width) release();
        };
        const onReturn = () => {
            const next = window.scrollY;
            if (next >= offset) return;
            minimum -= offset - next;
            offset = next;
            if (next <= 0 || minimum <= 0) release();
            else box.style.minHeight = Math.ceil(minimum) + "px";
        };
        if (box.offsetHeight > minimum || offset <= 0) {
            release();
            return;
        }
        window.addEventListener("scroll", onReturn, { passive: true });
        window.addEventListener("resize", onResize);
        box.dataset.scrollReserve = "";
        return release;
    }, [pendingTab, selectedType]);

    const changeType = (type: PublicBrowseType) => {
        if (type === selectedType) return;
        // At the top, categories count toward the first screen. Keep a visible footer
        // stationary, and reserve the feed itself when switching below the categories.
        if (window.scrollY <= 0) setReserveFeedHeight(false);
        else if (feed.current && feed.current.getBoundingClientRect().bottom >= document.documentElement.clientHeight) {
            setReserveFeedHeight(true);
        }
        setSelectedType(type);
    };

    return (
        <section
            ref={feed} role="region"
            aria-label="Explore listings"
            aria-labelledby="home-feed-heading"
            className="flex flex-auto flex-col pb-8 md:pt-3 md:pb-12"
        >
            <div className={cn(
                "mx-auto flex w-full max-w-7xl flex-auto flex-col px-3 sm:px-6 lg:px-8",
                reserveFeedHeight && "min-h-[var(--home-height)]"
            )}>
                <div className="mb-3 md:space-y-1">
                    <div className="sr-only md:not-sr-only md:flex md:items-center md:justify-between md:gap-2">
                        <h2 id="home-feed-heading" className="text-h4 font-semibold tracking-tight text-foreground">
                            Explore listings
                        </h2>
                        <span role="status" className="text-caption text-foreground-secondary">
                            {loadingGrid ? "Loading listings" : isFetching ? "Updating…" : ""}
                        </span>
                    </div>
                    <ListingTypeTabs activeType={selectedType} onTypeChange={changeType} />
                </div>

                <div ref={results} className="group/results flex flex-auto flex-col data-[scroll-reserve]:block">
                    {loadingGrid && <FeedSkeletonGrid pendingTab={pendingTab} />}

                    {!loadingGrid && (
                        <div className="flex flex-auto flex-col group-data-[scroll-reserve]/results:sticky top-[var(--page-header-offset)]">
                            {isError && <FeedErrorState busy={isFetching} onRetry={() => refetch()} />}
                            {!isError && displayedAds.length === 0 && <FeedEmptyState selectedType={selectedType} />}

                            {displayedAds.length > 0 && (
                                <>
                                    <div aria-busy={isFetching} className={cn(gridCardLayout.grid, "transition-opacity duration-200", isFetching && "opacity-80")}>
                                        {displayedAds.map((ad, index) => (
                                            <AdCardGrid key={ad.id} showBusinessBadge={false} className={gridCardLayout.homeCard}
                                                ad={ad}
                                                href={buildPublicListingDetailRoute({
                                                    id: ad.id,
                                                    listingType: ad.listingType,
                                                    title: ad.title,
                                                    seoSlug: ad.seoSlug,
                                                })}
                                                priority={index < 4}
                                            />
                                        ))}
                                    </div>

                                    {canLoadMore && !isError && (
                                        <div className="mt-6 md:mt-10 flex justify-center px-4 sm:px-0">
                                            <Button
                                                variant="outline" size="lg"
                                                onClick={() => {
                                                    if (!nextCursor?.createdAt) return;
                                                    startTransition(() => {
                                                        setCursor(nextCursor);
                                                    });
                                                }}
                                                disabled={isFetching}
                                                aria-label="Load more listings"
                                                aria-busy={isFetching}
                                                className="w-full sm:w-auto min-w-[220px] rounded-full border-2 border-border-hover hover:border-primary hover:bg-primary/5 text-foreground font-semibold shadow-sm hover:shadow-sm transition-colors cursor-pointer"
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
                    )}
                </div>
            </div>
        </section>
    );
}
