import { useCallback } from "react";
import { useAdminCrudList, type AdminListPagination } from "@/hooks/useAdminCrudList";
import { AdminApiError } from "@/lib/api/adminClient";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import {
    type AdminCollectionFilters, type AdminResponseLike, type CatalogPageOptions,
    type MutationOptions, fetchAdminCatalogPage,
} from './catalogCollectionQuery';

async function runAction(
    operation: () => Promise<AdminResponseLike>,
    { successMessage, errorMessage, onSuccess, onError }: MutationOptions
) {
    try {
        const response = await operation();
        if (!response.success) {
            const message = response.message || errorMessage;
            showAdminPopup({ type: "error", title: "Error", message });
            await onError?.(new Error(message));
            return false;
        }
        showAdminPopup({ type: "success", title: "Success", message: successMessage });
        await onSuccess?.();
        return true;
    } catch (error) {
        const message = AdminApiError.resolveMessage(error, errorMessage);
        showAdminPopup({ type: "error", title: "Error", message });
        await onError?.(error);
        return false;
    }
}

export function useCatalogPage<T extends { id: string }, F extends AdminCollectionFilters>(
    { initialFilters, initialPagination, fetchList, listErrorMessage }: CatalogPageOptions<F>,
    options?: { initialFilters?: Partial<F>; initialPagination?: Partial<AdminListPagination> }
) {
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

    const list = useAdminCrudList<T, F>({
        initialFilters: { ...initialFilters, ...options?.initialFilters },
        fetchPage,
        initialPagination: { ...initialPagination, ...options?.initialPagination },
    });
    return { ...list, runAction };
}
