"use client";
import type { ModerationItem } from "./moderationTypes";
import { resolveLocationDisplay } from "@/lib/location/display";
import { getListingAttribute, getListingPresentation } from "./listingPresentation";
import { ListingTypeValue } from "@esparex/contracts";

type ViewAdReportContext = {
    reportId: string;
    reason: string;
    reportCount: number;
    reportedAt?: string;
    isAutoHidden?: boolean;
    status: string;
    onTakeDown?: () => Promise<void> | void;
    onDismiss?: () => Promise<void> | void;
    onReview?: () => Promise<void> | void;
};

export type ViewAdModalProps = {
    open: boolean;
    ad: ModerationItem | null;
    listingType?: ListingTypeValue;
    loading?: boolean;
    error?: string;
    onClose: () => void;
    onApprove?: (adId: string) => Promise<void> | void;
    onReject?: (adId: string) => void;
    onDeactivate?: (adId: string) => Promise<void> | void;
    onActivate?: (adId: string) => Promise<void> | void;
    onBlockSeller?: (sellerId: string) => Promise<void> | void;
    onExtend?: (adId: string) => Promise<void> | void;
    reportContext?: ViewAdReportContext;
};

export const IMAGE_FALLBACK = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='600' viewBox='0 0 800 600'%3E%3Crect width='800' height='600' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='24' fill='%2394a3b8'%3ENo Image%3C/text%3E%3C/svg%3E";

export function prepareModerationDetail({
    open,
    ad,
    listingType,
    loading,
    error,
    onClose,
    onApprove,
    onReject,
    onDeactivate,
    onActivate,
    onBlockSeller,
    onExtend,
    reportContext,
}: ViewAdModalProps) {

    const locationDisplay = ad
        ? resolveLocationDisplay({
            locationLabel: ad.locationLabel,
            coordinates: ad.locationCoordinates,
            fallbackDisplay: "Location not provided",
            emptyText: "Location not provided",
        })
        : "Location not provided";
    const effectiveListingType = listingType || ad?.listingType;
    const presentation = getListingPresentation(effectiveListingType);
    const attribute = ad ? getListingAttribute(ad, effectiveListingType) : null;

    return {
        open, ad, loading, error, onClose, onApprove, onReject, onDeactivate, onActivate, onBlockSeller,
        onExtend, reportContext, locationDisplay, effectiveListingType, presentation, attribute,
    };
}
