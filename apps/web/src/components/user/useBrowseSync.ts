"use client";
import { useCallback, useEffect, useMemo } from "react";
import { shouldApplyLocationFilter } from "@/lib/location/queryMode";
import { buildPublicBrowseRoute, type PublicBrowseRouteParams } from "@/lib/publicBrowseRoutes";
import { useBrowseFilterPipeline } from "@/components/user/useBrowseFilterPipeline";
import { useBrowseQuery } from './useBrowseQuery';

export function useBrowseSync<TItem, TFilters>(browseQueryState: ReturnType<typeof useBrowseQuery<TItem, TFilters>>) {
    const {
        browseType, initialCategory, initialSearchQuery, initialResults, isLoaded, query,
        selectedCategory, sort, page, routeParams, router, debounceRef, skippedInitialFetchRef, urlLocationId,
        urlLocationLabel, urlRadiusKm, stableLocation, categoriesRef, brandId, modelId,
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
      if (pendingSearch.current) clearTimeout(pendingSearch.current);
    };
  }, [debounceRef, routeParams]);

  const hasLocationFilter = useMemo(() => {
    return shouldApplyLocationFilter(stableLocation, urlLocationId);
  }, [stableLocation, urlLocationId]);

  const shouldUseInitialResults = useMemo(
    () =>
      page === 1 && Boolean(initialResults) && !initialResults?.failed &&
      query.trim() === initialSearchQuery.trim() &&
      selectedCategory === (initialCategory ?? "") &&
      sort === "newest" &&
      !hasLocationFilter &&
      minPrice === undefined &&
      maxPrice === undefined &&
      !brandId && !modelId && deviceCondition === undefined,
    [brandId, modelId, deviceCondition, page, hasLocationFilter, initialCategory, initialResults, initialSearchQuery, maxPrice, minPrice, query, selectedCategory, sort]
  );

  useEffect(() => {
    if (!isLoaded) return;
    if (!skippedInitialFetchRef.current) {
      skippedInitialFetchRef.current = true;
      if (shouldUseInitialResults) {
        setLoading(false);
        return;
      }
    }
    void loadPageData(page);
  }, [page, skippedInitialFetchRef, loadPageData, isLoaded, setLoading, shouldUseInitialResults]);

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
    deviceCondition,
    brandId,
  });

  const updateBrowse = useCallback((changes: PublicBrowseRouteParams) => {
    const url = buildPublicBrowseRoute({
      ...routeParams,
      type: browseType,
      q: query,
      category: selectedCategory,
      categoryId: undefined,
      page: undefined,
      ...changes,
    });
    router.push(url, { scroll: false });
  }, [routeParams, browseType, query, selectedCategory, router]);

  return { activeFilterBadges, activeFilterCount, updateBrowse };
}
