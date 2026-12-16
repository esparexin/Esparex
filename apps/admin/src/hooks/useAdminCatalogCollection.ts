import { useCallback } from "react";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { type AdminCollectionFilters, type AdminResponseLike, type MutationOptions, extractAdminApiErrorMessage } from './catalogCollectionQuery';
import { useCatalogPage } from './useCatalogPage';

export { type AdminResponseLike } from './catalogCollectionQuery';
export function useAdminCatalogCollection<
    T extends { id: string },
    F extends AdminCollectionFilters,
    CreatePayload,
    UpdatePayload = CreatePayload,
>(...args: Parameters<typeof useCatalogPage<T, F, CreatePayload, UpdatePayload>>) {
    const catalogPageState = useCatalogPage<T, F, CreatePayload, UpdatePayload>(...args);
    const {
        createItem, createSuccessMessage, createErrorMessage, updateItem, updateSuccessMessage,
        updateErrorMessage, deleteItem, deleteSuccessMessage, deleteErrorMessage, deleteStrategy,
        items, setItems, loading, error, pagination, filters, setFilters, setPage, refresh,
    } = catalogPageState;

    const runAction = useCallback(
        async (
            operation: () => Promise<AdminResponseLike>,
            { successMessage, errorMessage, onSuccess, onError }: MutationOptions & { onError?: (error: unknown) => void | Promise<void> }
        ) => {
            try {
                const response = await operation();
                if (!response.success) {
                    const message = response.message || errorMessage;
                    showAdminPopup({ type: "error", title: "Error", message });
                    if (onError) {
                        await onError(new Error(message));
                    }
                    return false;
                }

                showAdminPopup({ type: "success", title: "Success", message: successMessage });
                if (onSuccess) {
                    await onSuccess();
                }
                return true;
            } catch (error) {
                const message = extractAdminApiErrorMessage(error, errorMessage);
                showAdminPopup({ type: "error", title: "Error", message });
                if (onError) {
                    await onError(error);
                }
                return false;
            }
        },
        []
    );

    const handleDelete = useCallback(
        async (id: string, options?: { onError?: (error: unknown) => void | Promise<void>; onSuccess?: () => void | Promise<void> }) => {
            return runAction(() => deleteItem(id), {
                successMessage: deleteSuccessMessage,
                errorMessage: deleteErrorMessage,
                onSuccess: async () => {
                    if (deleteStrategy === "filter") {
                        setItems((prev) => prev.filter((item) => item.id !== id));
                    } else {
                        await refresh();
                    }
                    if (options?.onSuccess) {
                        await options.onSuccess();
                    }
                },
                onError: options?.onError,
            });
        },
        [
            deleteErrorMessage,
            deleteItem,
            deleteStrategy,
            deleteSuccessMessage,
            refresh,
            runAction,
            setItems,
        ]
    );

    const handleCreate = useCallback(
        async (data: CreatePayload) =>
            runAction(() => createItem(data), {
                successMessage: createSuccessMessage,
                errorMessage: createErrorMessage,
                onSuccess: async () => {
                    await refresh();
                },
            }),
        [createErrorMessage, createItem, createSuccessMessage, refresh, runAction]
    );

    const handleUpdate = useCallback(
        async (id: string, data: UpdatePayload) =>
            runAction(() => updateItem(id, data), {
                successMessage: updateSuccessMessage,
                errorMessage: updateErrorMessage,
                onSuccess: async () => {
                    await refresh();
                },
            }),
        [refresh, runAction, updateErrorMessage, updateItem, updateSuccessMessage]
    );

    return {
        items,
        setItems,
        loading,
        error,
        pagination,
        filters,
        setFilters,
        setPage,
        refresh,
        runAction,
        handleDelete,
        handleCreate,
        handleUpdate,
    };
}
