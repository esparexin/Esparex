"use client";
import { useCallback, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Category } from "@/lib/api/user/categories";
import { useLocationData, type LocationData } from "@/context/LocationContext";
import { sanitizeLocationLabel } from "@esparex/shared";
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
  buildFilters: (args: {
    page: number;
    pageSize: number;
    query: string;
    selectedCategory: string;
    categories: Category[];
    location: LocationData;
    sort: SortOption;
    urlLocationId?: string;
    urlLocationLabel?: string;
    radiusKm?: number;
    minPrice?: number;
    maxPrice?: number;
    deviceCondition?: string;
  }) => TFilters;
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
  const routeParams = parsePublicBrowseParams(searchParams);
  const routeCategory = resolvePublicBrowseCategory(routeParams) ?? "";

  const initialSelectedCategory = routeCategory || initialCategory || "";
  const initialSort = (routeParams.sort as SortOption | undefined) ?? "newest";
  const initialPage = routeParams.page && routeParams.page > 0 ? routeParams.page : 1;

  const [query, setQuery] = useState(routeParams.q ?? initialSearchQuery);
  const [inputValue, setInputValue] = useState(routeParams.q ?? initialSearchQuery);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialSelectedCategory);
  const [sort, setSort] = useState<SortOption>(initialSort);
  const [view, setView] = usePersistedBrowseView("grid");
  const [page, setPage] = useState(initialPage);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skippedInitialFetchRef = useRef(false);
  const urlLocationId = routeParams.locationId ?? "";
  const urlLocationLabel = sanitizeLocationLabel(routeParams.location) ?? "";
  const urlRadiusKm = routeParams.radiusKm;
  const stableLocation = location;
  const categoriesRef = useRef<Category[]>(initialCategories ?? []);
  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");
  const urlDeviceCondition = searchParams.get("condition") || searchParams.get("deviceCondition") || "";
  const urlBrandId = searchParams.get("brandId") || "";
  const minPrice = minPriceParam ? Number.parseInt(minPriceParam, 10) : undefined;
  const maxPrice = maxPriceParam ? Number.parseInt(maxPriceParam, 10) : undefined;
  const deviceCondition = urlDeviceCondition === "power_on" || urlDeviceCondition === "power_off" ? urlDeviceCondition : undefined;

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
        deviceCondition,
      }),
    [buildFilters, deviceCondition, maxPrice, minPrice, pageSize, query, selectedCategory, sort, stableLocation, urlLocationId, urlLocationLabel, urlRadiusKm]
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
        setQuery, inputValue, setInputValue, selectedCategory, setSelectedCategory, sort, setSort, view,
        setView, initialPage, page, setPage, debounceRef, skippedInitialFetchRef, urlLocationId, urlLocationLabel,
        urlRadiusKm, stableLocation, categoriesRef, urlDeviceCondition, urlBrandId, minPrice, maxPrice,
        deviceCondition, items, total, hasMore, loading, setLoading, error, categories, loadPageData,
    };
}
