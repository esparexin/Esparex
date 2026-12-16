import { useCallback, useEffect, useRef, useState } from "react";

export type AdminListPagination = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

type AdminListResult<T> = {
    items: T[];
    pagination?: Partial<AdminListPagination> & { pages?: number };
    error?: string | null;
};

interface UseAdminCrudListOptions<T, F extends object> {
    initialFilters: F;
    fetchPage: (params: {
        filters: F;
        pagination: AdminListPagination;
        signal?: AbortSignal;
    }) => Promise<AdminListResult<T>>;
    initialPagination?: Partial<AdminListPagination>;
}

const DEFAULT_PAGINATION: AdminListPagination = {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
};

export function useCrudFilters<T, F extends object>({
    initialFilters,
    fetchPage,
    initialPagination,
}: UseAdminCrudListOptions<T, F>) {

    const [items, setItems] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState<AdminListPagination>({
        ...DEFAULT_PAGINATION,
        ...initialPagination,
    });
    const [filters, setFiltersState] = useState<F>(initialFilters);
    const isFirstMount = useRef(true);
    const requestSeq = useRef(0);
    const abortControllerRef = useRef<AbortController | null>(null);

    const serializedFilters = JSON.stringify(initialFilters);
    const serializedPagination = JSON.stringify(initialPagination);

    // Compare defaults by value so equivalent inline props preserve local edits.
    const [previousFilters, setPreviousFilters] = useState(serializedFilters);
    const [previousPagination, setPreviousPagination] = useState(serializedPagination);

    if (previousFilters !== serializedFilters) {
        setPreviousFilters(serializedFilters);
        setFiltersState(initialFilters);
    }

    if (previousPagination !== serializedPagination) {
        setPreviousPagination(serializedPagination);
        if (initialPagination) {
            const next = { ...pagination, ...initialPagination };
            if (pagination.page !== next.page || pagination.limit !== next.limit ||
                pagination.total !== next.total || pagination.totalPages !== next.totalPages) {
                setPagination(next);
            }
        }
    }

    // Reset to page 1 whenever filters change (skip the initial mount)
    const setFilters = useCallback((updater: React.SetStateAction<F>) => {
        if (!isFirstMount.current) {
            setPagination(prev => ({ ...prev, page: 1 }));
        }
        setFiltersState(updater);
    }, []);

    useEffect(() => {
        isFirstMount.current = false;
    }, []);

    const page = pagination.page;
    const limit = pagination.limit;

    return {
        fetchPage, items, setItems, loading, setLoading, error, setError, pagination, setPagination,
        filters, requestSeq, abortControllerRef, setFilters, page, limit,
    };
}
