"use client";
import { scheduleSearch } from "@esparex/shared";
import { useCallback } from "react";
import type { SortOption } from "@/components/search/SearchResultsHeader";
import { buildPublicBrowseRoute } from "@/lib/publicBrowseRoutes";
import { useBrowseQuery } from './useBrowseQuery';
import { useBrowseSync } from './useBrowseSync';

const SEARCH_DEBOUNCE_MS = 350;

export function useBrowseListingsController<TItem, TFilters>(...args: Parameters<typeof useBrowseQuery<TItem, TFilters>>) {
  const state = useBrowseQuery<TItem, TFilters>(...args);
  const { activeFilterBadges, activeFilterCount, updateBrowse } = useBrowseSync(state);
  const { browseType, router, page, loadPageData, debounceRef, loading, hasMore } = state;

  const handleInputChange = useCallback((value: string) => {
    debounceRef.current?.();
    if (value.trim() === state.query.trim()) return;
    debounceRef.current = scheduleSearch(() => updateBrowse({ q: value }), SEARCH_DEBOUNCE_MS);
  }, [debounceRef, updateBrowse, state.query]);

  const handleCategoryChange = useCallback((value: string) => {
    updateBrowse({ category: value === "all" ? undefined : value });
  }, [updateBrowse]);

  const handleSortChange = useCallback((sort: SortOption) => updateBrowse({ sort }), [updateBrowse]);

  const handleReset = useCallback(() => {
    debounceRef.current?.();
    router.push(buildPublicBrowseRoute({ type: browseType }), { scroll: false });
  }, [browseType, router, debounceRef]);

  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) updateBrowse({ page: page + 1 });
  }, [loading, hasMore, updateBrowse, page]);

  const handleRetry = useCallback(() => {
    void loadPageData(page);
  }, [loadPageData, page]);

  return {
    ...state, updateBrowse, activeFilterCount, activeFilterBadges,
    handleInputChange, handleCategoryChange, handleSortChange, handleReset, handleLoadMore, handleRetry,
  };
}
