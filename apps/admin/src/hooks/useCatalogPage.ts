import { useCallback } from "react";
import { useAdminCrudList, type AdminListPagination } from "@/hooks/useAdminCrudList";
import { type AdminCollectionFilters, type UseAdminCatalogCollectionOptions, fetchAdminCatalogPage } from './catalogCollectionQuery';

export function useCatalogPage<T extends { id: string }, F extends AdminCollectionFilters, CreatePayload, UpdatePayload = CreatePayload>({
    initialFilters,
    fetchList,
    listErrorMessage,
    createItem,
    createSuccessMessage,
    createErrorMessage,
    updateItem,
    updateSuccessMessage,
    updateErrorMessage,
    deleteItem,
    deleteSuccessMessage,
    deleteErrorMessage,
    _deleteConfirmMessage,
    deleteStrategy = "filter",
    initialPagination,
}: UseAdminCatalogCollectionOptions<F, CreatePayload, UpdatePayload>, options?: { initialFilters?: Partial<F>; initialPagination?: Partial<AdminListPagination> }) {

    const fetchPage = useCallback(
        (params: { filters: F; pagination: AdminListPagination; signal?: AbortSignal }) =>
            fetchAdminCatalogPage<T, F>({
                filters: params.filters,
                pagination: params.pagination,
                fetchList,
                errorMessage: listErrorMessage,
                signal: params.signal,
            }),
        [fetchList, listErrorMessage]
    );

    const {
        items,
        setItems,
        loading,
        error,
        pagination,
        filters,
        setFilters,
        setPage,
        refresh,
    } = useAdminCrudList<T, F>({
        initialFilters: {
            ...initialFilters,
            ...options?.initialFilters,
        } as F,
        fetchPage,
        initialPagination: {
            ...initialPagination,
            ...options?.initialPagination,
        },
    });

    return {
        createItem, createSuccessMessage, createErrorMessage, updateItem, updateSuccessMessage,
        updateErrorMessage, deleteItem, deleteSuccessMessage, deleteErrorMessage, deleteStrategy,
        options, items, setItems, loading, error, pagination, filters, setFilters, setPage, refresh,
    };
}
