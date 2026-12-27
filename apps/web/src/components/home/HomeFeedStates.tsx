"use client";
import { useLayoutEffect, useRef } from "react";
import { Button, EmptyState, PackageOpen } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { AdCardSkeleton } from "@/components/user/ad-card";
import { gridCardLayout } from "@/components/user/ad-card/AdCardSkeleton";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { HOME_FEED_PAGE_SIZE } from "./useHomeFeedClientModel";

export function FeedSkeletonGrid({ pendingTab }: { pendingTab: boolean }) {
    const grid = useRef<HTMLDivElement>(null);
    // Read the last native offset before React removes the loading rows. A shorter
    // response must not clamp momentum. Release any excess as the user returns.
    useLayoutEffect(() => {
        const box = grid.current?.parentElement;
        if (!box || !pendingTab) return;
        return () => {
            if (window.scrollY <= 0) return;
            const rect = box.getBoundingClientRect();
            const viewport = document.documentElement.clientHeight;
            const minimum = Math.ceil(Math.min(rect.height, viewport - rect.top));
            if (minimum > 0) box.style.minHeight = minimum + "px";
        };
    }, [pendingTab]);

    return (
        <div ref={grid} aria-hidden="true" className={gridCardLayout.grid}>
            {Array.from({ length: HOME_FEED_PAGE_SIZE }).map((_, index) => (
                <AdCardSkeleton key={index} className={cn(gridCardLayout.homeCard, "[&_*]:animate-none")} />
            ))}
        </div>
    );
}

export function FeedErrorState({ onRetry, busy }: { busy: boolean; onRetry: () => void }) {
    return (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-6 text-center">
            <p role="alert" className="text-body text-destructive mb-3">
                Failed to load listings. Please try again.
            </p>
            <Button variant="outline" className="h-11" disabled={busy} onClick={onRetry}>
                Retry
            </Button>
        </div>
    );
}

export function FeedEmptyState({ selectedType }: { selectedType?: PublicBrowseType }) {
    const typeLabel =
        selectedType === "service"
            ? "services"
            : selectedType === "spare_part"
            ? "spare parts"
            : selectedType === "ad"
            ? "devices"
            : "listings";
    return (
        <EmptyState
            variant="simple"
            icon={PackageOpen}
            title={`No ${typeLabel} available right now.`}
            description="Try another listing type or change your location."
            className="py-8 sm:flex-auto sm:py-4 motion-reduce:animate-none"
        />
    );
}
