"use client";
import { type BrowseBuildFiltersArgs } from "@/components/user/BrowseListingsView";
import { applyRequestedLocationFilters, applyProximityLocationFilters, buildBaseBrowseFilters } from "@/components/user/browseFilterBuilders";
import { type ListingFilters } from "@/lib/api/user/listings";
import { PUBLIC_BROWSE_SORT_MAP } from "@/lib/publicBrowseSort";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";

const DEFAULT_RADIUS_KM = 50;

export const buildAdFilters = ({
  page,
  pageSize,
  query,
  selectedCategory,
  categories,
  location,
  sort,
  urlLocationId,
  urlLocationLabel,
  radiusKm,
  minPrice,
  maxPrice,
  deviceCondition,
  brandId,
  modelId,
}: BrowseBuildFiltersArgs): ListingFilters => {
  const filters = buildBaseBrowseFilters<ListingFilters>({
    page,
    pageSize,
    query,
    selectedCategory,
    categories,
    minPrice,
    maxPrice,
    deviceCondition,
  });

  if (brandId) filters.brandId = brandId;
  if (modelId) filters.modelId = modelId;
  filters.sortBy = PUBLIC_BROWSE_SORT_MAP[sort];

  if (
    !applyRequestedLocationFilters({
      filters,
      urlLocationId,
      urlLocationLabel,
      radiusKm,
    })
  ) {
    applyProximityLocationFilters({
      filters,
      location,
      radiusKm: radiusKm ?? DEFAULT_RADIUS_KM,
    });
  }

  return filters;
};

export const TYPE_CONFIG: Record<
  PublicBrowseType,
  {
    plural: string;
    placeholder: string;
    ariaLabel: string;
    emptyTitle: string;
    logScope: string;
  }
> = {
  all: {
    plural: "listings",
    placeholder: "Search devices, services, spare parts...",
    ariaLabel: "Search marketplace listings",
    emptyTitle: "No listings found",
    logScope: "BrowseAll",
  },
  ad: {
    plural: "devices",
    placeholder: "Search devices...",
    ariaLabel: "Search marketplace devices",
    emptyTitle: "No devices found",
    logScope: "BrowseAds",
  },
  service: {
    plural: "services",
    placeholder: "Search repair services...",
    ariaLabel: "Search services",
    emptyTitle: "No services found",
    logScope: "BrowseServices",
  },
  spare_part: {
    plural: "spare parts",
    placeholder: "Search spare parts...",
    ariaLabel: "Search spare parts",
    emptyTitle: "No spare parts found",
    logScope: "BrowseSpareParts",
  },
};
