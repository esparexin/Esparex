"use client";
import { BROWSE_IMAGE_SIZES } from "@/lib/imageSizes";
import { useCallback } from "react";
import { BrowseListingsView } from "@/components/user/BrowseListingsView";
import { AdCardGrid, AdCardList } from "@/components/user/ad-card";
import type { Category } from "@/lib/api/user/categories";
import { getAdsPage, type UserListing, type ListingFilters, type ListingPageResult } from "@/lib/api/user/listings";
import { API_ROUTES } from "@/lib/api/routes";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { TYPE_CONFIG, buildAdFilters } from './browseAdFilters';

interface BrowseAdsProps {
  browseType?: PublicBrowseType;
  initialCategory?: string;
  initialSearchQuery?: string;
  initialResults?: ListingPageResult;
  initialCategories?: Category[];
}

export function BrowseAds({
  browseType = "all",
  initialCategory,
  initialSearchQuery = "",
  initialResults,
  initialCategories,
}: BrowseAdsProps) {
  const handleFetchPage = useCallback(
    (filters: ListingFilters) =>
      getAdsPage(
        { ...filters, type: browseType },
        { endpoint: API_ROUTES.USER.LISTINGS }
      ),
    [browseType]
  );

  const resolvedBrowseType: PublicBrowseType = browseType ?? "all";
  const typeConfig = TYPE_CONFIG[resolvedBrowseType];

  const handleGetEmptyDescription = useCallback(
    (searchQuery: string) =>
      searchQuery
        ? `No ${typeConfig.plural} matching "${searchQuery}".`
        : `No ${typeConfig.plural} available in this area yet.`,
    [typeConfig.plural]
  );

  const handleRenderCard = useCallback(
    (listing: UserListing, view: "grid" | "list", index: number) => {
      const href = buildPublicListingDetailRoute({
        id: listing.id,
        listingType: listing.listingType,
        seoSlug: listing.seoSlug,
        title: listing.title,
      });
      return view === "list" ? (
        <AdCardList key={listing.id} ad={listing} href={href} priority={index < 4} />
      ) : (
        <AdCardGrid key={listing.id} ad={listing} href={href} priority={index < 4} sizes={BROWSE_IMAGE_SIZES} showBusinessBadge={false} />
      );
    },
    []
  );

  const handleGetItemKey = useCallback((listing: UserListing) => listing.id, []);

  return (
    <BrowseListingsView<UserListing, ListingFilters>
      browseType={browseType}
      initialCategory={initialCategory}
      initialSearchQuery={initialSearchQuery}
      initialResults={initialResults}
      initialCategories={initialCategories}
      logScope={typeConfig.logScope}
      loadErrorMessage={`Failed to load ${typeConfig.plural}. Please try again.`}
      buildFilters={buildAdFilters}
      fetchPage={handleFetchPage}
      searchAriaLabel={typeConfig.ariaLabel}
      searchPlaceholder={typeConfig.placeholder}
      inputClassName="pl-9 h-11 rounded-xl"
      selectTriggerClassName="flex-1 sm:flex-none sm:w-[160px] h-11 rounded-xl"
      emptyTitle={typeConfig.emptyTitle}
      getEmptyDescription={handleGetEmptyDescription}
      renderCard={handleRenderCard}
      getItemKey={handleGetItemKey}
    />
  );
}
