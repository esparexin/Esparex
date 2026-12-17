"use client";
import type { UserPage } from "@/lib/routeUtils";
import type { User } from "@esparex/contracts";
import type { ListingCanonicalBasePath } from "@/app/(public)/ads/[slug]/ListingPageClient";
import type { UserListing as Ad } from "@/lib/api/user/listings";

export interface ListingDetailProps {
  adId: string | number | null;
  initialAd?: Ad | null;
  navigateTo: (page: UserPage, adId?: string | number, category?: string, sellerIdOrBusinessId?: string, serviceId?: string, sellerId?: string, sellerType?: "business" | "individual") => void;
  navigateBack?: () => void;
  user?: User | null;
  /** Canonical domain context from the server render factory. Drives breadcrumbs and tab sets. */
  canonicalBasePath?: ListingCanonicalBasePath;
  navigationContext?: {
    returnPage?: string;
    returnBusinessId?: string;
    returnTab?: "about" | "ads" | "services" | "parts";
    returnScrollPosition?: number;
  };
}
