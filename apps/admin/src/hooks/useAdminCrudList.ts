import { useCallback, useEffect } from "react";
import { useCrudFilters } from './useCrudFilters';

export { type AdminListPagination } from './useCrudFilters';
export function useAdminCrudList<T, F extends object>(...args: Parameters<typeof useCrudFilters<T, F>>) {
    const crudFiltersState = useCrudFilters<T, F>(...args);
    const {
        fetchPage, items, setItems, loading, setLoading, error, setError, pagination, setPagination,
        filters, requestSeq, abortControllerRef, setFilters, page, limit,
    } = crudFiltersState;

    const refresh = useCallback(async () => {
        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;
        const seq = requestSeq.current + 1;
        requestSeq.current = seq;
        setLoading(true);
        setError(null);
        try {
            const result = await fetchPage({
                filters: filters,
                pagination: { page, limit, total: 0, totalPages: 0 },
                signal: controller.signal,
            });
            if (controller.signal.aborted || seq !== requestSeq.current) {
                return;
            }

            setItems(result.items);

            const nextPagination = result.pagination;
            if (nextPagination) {
                setPagination((prev) => {
                    const newPage = nextPagination.page ?? prev.page;
                    const newLimit = nextPagination.limit ?? prev.limit;
                    const newTotal = nextPagination.total ?? result.items.length;
                    const newTotalPages = nextPagination.totalPages ?? nextPagination.pages ?? prev.totalPages;

                    if (
                        prev.page === newPage &&
                        prev.limit === newLimit &&
                        prev.total === newTotal &&
                        prev.totalPages === newTotalPages
                    ) {
                        return prev;
                    }

                    return { ...prev, page: newPage, limit: newLimit, total: newTotal, totalPages: newTotalPages };
                });
            } else {
                setPagination((prev) => {
                    const newTotal = result.items.length;
                    const newTotalPages = prev.totalPages || 1;

                    if (prev.total === newTotal && prev.totalPages === newTotalPages) {
                        return prev;
                    }

                    return { ...prev, total: newTotal, totalPages: newTotalPages };
                });
            }

            if (result.error) {
                setError(result.error);
            }
        } catch (err) {
            if (err instanceof Error && err.name === "AbortError") {
                return;
            }
            if (seq !== requestSeq.current) {
                return;
            }
            setError(err instanceof Error ? err.message : "An unexpected error occurred");
        } finally {
            if (seq === requestSeq.current) {
                setLoading(false);
            }
        }
    }, [abortControllerRef, requestSeq, setError, setItems, setLoading, setPagination, fetchPage, filters, page, limit]);

    useEffect(() => {
        void (async () => { await refresh(); })();
        return () => abortControllerRef.current?.abort();
    }, [abortControllerRef, refresh]);

    return {
        items,
        setItems,
        loading,
        error,
        pagination,
        setPagination,
        filters,
        setFilters,
        setPage: (page: number) => setPagination((prev) => ({ ...prev, page })),
        refresh,
    };
}
