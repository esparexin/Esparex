"use client";
import { startTransition, useCallback } from "react";
import type { SortOption } from "@/components/search/SearchResultsHeader";
import { buildPublicBrowseRoute } from "@/lib/publicBrowseRoutes";
import { useBrowseQuery } from './useBrowseQuery';
import { useBrowseSync } from './useBrowseSync';

const SEARCH_DEBOUNCE_MS = 350;

export function useBrowseListingsController<TItem, TFilters>(...args: Parameters<typeof useBrowseQuery<TItem, TFilters>>) {
    const browseQueryState = useBrowseQuery<TItem, TFilters>(...args);
    const browseSyncState = useBrowseSync<TItem, TFilters>(browseQueryState);
    const {
        browseType, router, query, setQuery, inputValue, setInputValue, selectedCategory,
        setSelectedCategory, sort, setSort, view, setView, page, setPage, debounceRef, items, total,
        hasMore, loading, error, categories,
    } = browseQueryState;
    const { fetchItems, activeFilterBadges, activeFilterCount, buildNextUrl } = browseSyncState;

  const handleInputChange = useCallback(
    (value: string) => {
      setInputValue(value);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setQuery(value);
        void router.push(buildNextUrl({ q: value }), { scroll: false });
      }, SEARCH_DEBOUNCE_MS);
    },
    [debounceRef, setInputValue, setQuery, buildNextUrl, router]
  );

  const handleCategoryChange = useCallback(
    (value: string) => {
      startTransition(() => {
        setSelectedCategory(value);
        setPage(1);
        void router.push(buildNextUrl({ category: value }), { scroll: false });
      });
    },
    [setPage, setSelectedCategory, buildNextUrl, router]
  );

  const handleSortChange = useCallback(
    (value: SortOption) => {
      startTransition(() => {
        setSort(value);
        setPage(1);
        void router.push(buildNextUrl({ sort: value }), { scroll: false });
      });
    },
    [setPage, setSort, buildNextUrl, router]
  );

  const handleReset = useCallback(() => {
    startTransition(() => {
      setQuery("");
      setInputValue("");
      setSelectedCategory("");
      setSort("newest");
      setPage(1);
      void router.push(buildPublicBrowseRoute({ type: browseType }), { scroll: false });
    });
  }, [setInputValue, setPage, setQuery, setSelectedCategory, setSort, browseType, router]);

  const handleLoadMore = useCallback(() => {
    const nextPage = page + 1;
    startTransition(() => {
      setPage(nextPage);
      void fetchItems(nextPage);
    });
  }, [setPage, fetchItems, page]);

  const handleRetry = useCallback(() => {
    void fetchItems(page);
  }, [fetchItems, page]);

  return {
    query,
    inputValue,
    selectedCategory,
    sort,
    view,
    loading,
    error,
    hasMore,
    total,
    categories,
    items,
    activeFilterCount,
    activeFilterBadges,
    setSelectedCategory,
    handleCategoryChange,
    handleSortChange,
    setView,
    handleInputChange,
    handleReset,
    handleLoadMore,
    handleRetry,
  };
}
