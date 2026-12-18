"use client";
import type { UserListing as Ad } from "@/lib/api/user/listings";
import type { User } from "@esparex/contracts";
import { type UserPage } from "@/lib/routeUtils";

export type UseListingDetailActionsProps = {
    ad: Ad | undefined;
    user: User | undefined;
    isAuthResolved: boolean;
    isOwner: boolean;
    isFavorited: boolean;
    adStatus: { isSold: boolean };
    categoryLabel: string;
    navigateTo: (page: UserPage, adId?: string | number, category?: string, sellerIdOrBusinessId?: string, serviceId?: string, sellerId?: string, sellerType?: "business" | "individual") => void;
    navigateBack?: () => void;
    refetch: () => void;
    setSoldOverride: (override: { adId: string; isSold: boolean; soldPlatform: string; soldAt: string }) => void;
    setShowReportDialog: (val: boolean) => void;
    setShowBoostDialog: (val: boolean) => void;
    setShowSoldDialog: (val: boolean) => void;
};
