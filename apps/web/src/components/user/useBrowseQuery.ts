"use client";
import { useCallback, useMemo, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Category } from "@/lib/api/user/categories";
import { useLocationData } from "@/context/LocationContext";
import { sanitizeLocationLabel } from "@esparex/shared";
import type { BrowseBuildFiltersArgs } from "./browseTypes";
import type { SortOption } from "@/components/search/SearchResultsHeader";
import { parsePublicBrowseParams, resolvePublicBrowseCategory, type PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { usePersistedBrowseView } from "@/components/user/browseViewPreference";
import { useBrowseAdsData, type BrowsePageResult } from "@/components/user/useBrowseAdsData";

interface BrowseListingsControllerConfig<TItem, TFilters> {
  browseType: PublicBrowseType;
  initialCategory?: string;
  initialSearchQuery?: string;
  initialResults?: BrowsePageResult<TItem>;
  initialCategories?: Category[];
  pageSize?: number;
  logScope: string;
  loadErrorMessage?: string;
  buildFilters: (args: BrowseBuildFiltersArgs) => TFilters;
  fetchPage: (filters: TFilters) => Promise<BrowsePageResult<TItem>>;
}

export function useBrowseQuery<TItem, TFilters>({
  browseType,
  initialCategory,
  initialSearchQuery = "",
  initialResults,
  initialCategories,
  pageSize = 20,
  logScope,
  loadErrorMessage = "Failed to load results. Please try again.",
  buildFilters,
  fetchPage,
}: BrowseListingsControllerConfig<TItem, TFilters>) {

  const router = useRouter();
  const searchParams = useSearchParams();
  const { location, isLoaded } = useLocationData();
  const routeParams = useMemo(() => parsePublicBrowseParams(searchParams), [searchParams]);
  const routeCategory = resolvePublicBrowseCategory(routeParams) ?? "";

  const selectedCategory = routeCategory || initialCategory || "";
  const sort = (routeParams.sort as SortOption | undefined) ?? "newest";
  const page = routeParams.page ?? 1;
  const query = routeParams.q ?? initialSearchQuery;
  const [view, setView] = usePersistedBrowseView("grid");
  const { minPrice, maxPrice, condition: deviceCondition, brands: brandId, modelId } = routeParams;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skippedInitialFetchRef = useRef(false);
  const urlLocationId = routeParams.locationId ?? "";
  const urlLocationLabel = sanitizeLocationLabel(routeParams.location) ?? "";
  const urlRadiusKm = routeParams.radiusKm;
  const stableLocation = location;
  const categoriesRef = useRef<Category[]>(initialCategories ?? []);
  const constructFilters = useCallback(
    (requestedPage: number) =>
      buildFilters({
        page: requestedPage,
        pageSize,
        query,
        selectedCategory,
        categories: categoriesRef.current,
        location: stableLocation,
        sort,
        urlLocationId: urlLocationId || undefined,
        urlLocationLabel: urlLocationLabel || undefined,
        radiusKm: urlRadiusKm,
        minPrice,
        maxPrice,
        deviceCondition, brandId, modelId,
      }),
    [buildFilters, brandId, modelId, deviceCondition, maxPrice, minPrice, pageSize, query, selectedCategory, sort, stableLocation, urlLocationId, urlLocationLabel, urlRadiusKm]
  );

  const {
    items,
    total,
    hasMore,
    loading,
    setLoading,
    error,
    categories,
    loadPageData,
  } = useBrowseAdsData<TItem, TFilters>({
    initialResults,
    initialCategories,
    logScope,
    loadErrorMessage,
    buildFilters: constructFilters,
    fetchPage,
  });

    return {
        browseType, initialCategory, initialSearchQuery, initialResults, router, isLoaded, query,
        routeParams, debounceRef, selectedCategory, sort, view, setView, page, skippedInitialFetchRef, urlLocationId, urlLocationLabel,
        urlRadiusKm, stableLocation, categoriesRef, brandId, modelId, minPrice, maxPrice,
        deviceCondition, items, total, hasMore, loading, setLoading, error, categories, loadPageData,
    };
}
