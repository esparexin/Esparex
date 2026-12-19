"use client";
import { useCallback, useEffect, useMemo } from "react";
import { shouldApplyLocationFilter } from "@/lib/location/queryMode";
import type { SortOption } from "@/components/search/SearchResultsHeader";
import { buildPublicBrowseRoute } from "@/lib/publicBrowseRoutes";
import { useBrowseFilterPipeline } from "@/components/user/useBrowseFilterPipeline";
import { useBrowseQuery } from './useBrowseQuery';

export function useBrowseSync<TItem, TFilters>(browseQueryState: ReturnType<typeof useBrowseQuery<TItem, TFilters>>) {
    const {
        browseType, initialCategory, initialSearchQuery, initialResults, isLoaded, query,
        selectedCategory, sort, initialPage, setPage, debounceRef, skippedInitialFetchRef, urlLocationId,
        urlLocationLabel, urlRadiusKm, stableLocation, categoriesRef, urlDeviceCondition, urlBrandId,
        minPrice, maxPrice, deviceCondition, setLoading, categories, loadPageData,
    } = browseQueryState;

  useEffect(() => {
    if (categories && categories.length > 0) {
      categoriesRef.current = categories;
    }
  }, [categoriesRef, categories]);

  useEffect(() => {
    const pendingSearch = debounceRef;
    return () => {
      if (pendingSearch.current) {
        clearTimeout(pendingSearch.current);
      }
    };
  }, [debounceRef]);

  const hasLocationFilter = useMemo(() => {
    return shouldApplyLocationFilter(stableLocation, urlLocationId);
  }, [stableLocation, urlLocationId]);

  const shouldUseInitialResults = useMemo(
    () =>
      initialPage === 1 && Boolean(initialResults) && !initialResults?.failed &&
      query.trim() === initialSearchQuery.trim() &&
      selectedCategory === (initialCategory ?? "") &&
      sort === "newest" &&
      !hasLocationFilter &&
      minPrice === undefined &&
      maxPrice === undefined &&
      deviceCondition === undefined,
    [deviceCondition, initialPage, hasLocationFilter, initialCategory, initialResults, initialSearchQuery, maxPrice, minPrice, query, selectedCategory, sort]
  );

  const fetchItems = useCallback(
    async (requestedPage: number) => {
      await loadPageData(requestedPage);
    },
    [loadPageData]
  );

  useEffect(() => {
    if (!isLoaded) return;
    if (!skippedInitialFetchRef.current && shouldUseInitialResults) {
      skippedInitialFetchRef.current = true;
      setLoading(false);
      return;
    }
    setPage(1);
    void fetchItems(1);
  }, [setPage, skippedInitialFetchRef, fetchItems, isLoaded, setLoading, shouldUseInitialResults]);

  const { activeFilterBadges, activeFilterCount } = useBrowseFilterPipeline({
    query,
    selectedCategory,
    categories,
    location: stableLocation,
    sort,
    urlLocationId,
    urlLocationLabel,
    urlRadiusKm,
    minPrice,
    maxPrice,
    deviceCondition: urlDeviceCondition,
    brandId: urlBrandId,
  });

  const buildNextUrl = useCallback(
    (overrides: Partial<{ q: string; category: string; sort: SortOption }> = {}) => {
      const hasOverride = (key: keyof typeof overrides) =>
        Object.prototype.hasOwnProperty.call(overrides, key);

      return buildPublicBrowseRoute({
        type: browseType,
        q: hasOverride("q") ? overrides.q : query,
        category: hasOverride("category") ? overrides.category : selectedCategory,
        sort: hasOverride("sort") ? overrides.sort : sort,
        locationId: urlLocationId || undefined,
        location: urlLocationId ? urlLocationLabel || undefined : undefined,
        radiusKm: urlRadiusKm,
      });
    },
    [browseType, query, selectedCategory, sort, urlLocationId, urlLocationLabel, urlRadiusKm]
  );

    return { fetchItems, activeFilterBadges, activeFilterCount, buildNextUrl };
}
