"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCategories, type Category } from "@/lib/api/user/categories";
import { appendUniqueBrowseItems } from "@/lib/browse/appendUniqueBrowseItems";
import logger from "@/lib/logger";

export type BrowsePageResult<T> = {
  failed?: boolean;
  data: T[];
  pagination: {
    total?: number;
    hasMore?: boolean;
  };
};

export interface UseBrowseAdsDataOptions<TItem, TFilters> {
  initialResults?: BrowsePageResult<TItem>;
  initialCategories?: Category[];
  pageSize?: number;
  logScope: string;
  loadErrorMessage?: string;
  buildFilters: (page: number) => TFilters;
  fetchPage: (filters: TFilters) => Promise<BrowsePageResult<TItem>>;
}

export function useBrowseAdsData<TItem, TFilters>({
  initialResults,
  initialCategories,
  logScope,
  loadErrorMessage = "Failed to load results. Please try again.",
  buildFilters,
  fetchPage,
}: UseBrowseAdsDataOptions<TItem, TFilters>) {
  const [items, setItems] = useState<TItem[]>(initialResults?.data ?? []);
  const [total, setTotal] = useState(initialResults?.pagination.total ?? 0);
  const [hasMore, setHasMore] = useState(initialResults?.pagination.hasMore ?? false);
  const [loading, setLoading] = useState(!initialResults);
  const [error, setError] = useState<string | null>(initialResults?.failed ? loadErrorMessage : null);
  const [categories, setCategories] = useState<Category[]>(initialCategories ?? []);

  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) {
      return;
    }

    getCategories()
      .then(setCategories)
      .catch((err) => {
        logger.warn(`[${logScope}] Failed to fetch categories:`, err);
      });
  }, [initialCategories, logScope]);

  const lastSuccess = useRef({ buildFilters, page: initialResults && !initialResults.failed ? 1 : 0 });
  const latestRequest = useRef(0);
  const loadPageData = useCallback(
    async (requestedPage: number) => {
      const request = ++latestRequest.current;
      setLoading(true);
      setError(null);

      try {
        const filters = buildFilters(requestedPage);
        const result = await fetchPage(filters);
        if (request !== latestRequest.current) return;
        if (result.failed) return setError(loadErrorMessage);

        const previous = lastSuccess.current;
        const append = previous.buildFilters === buildFilters && previous.page > 0 && requestedPage === previous.page + 1;
        lastSuccess.current = { buildFilters, page: requestedPage };
        setItems(prev => append ? appendUniqueBrowseItems(prev, result.data) : result.data);
        setTotal(result.pagination.total ?? result.data.length);
        setHasMore(result.pagination.hasMore ?? false);
      } catch (fetchError) {
        if (request !== latestRequest.current) return;
        logger.error(`[${logScope}] Data loading error:`, fetchError);
        setError(loadErrorMessage);
      } finally {
        if (request === latestRequest.current) setLoading(false);
      }
    },
    [buildFilters, fetchPage, loadErrorMessage, logScope]
  );

  return {
    items,
    total,
    hasMore,
    loading,
    setLoading,
    error,
    setError,
    categories,
    loadPageData,
    setItems,
  };
}
