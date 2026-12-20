import { useCallback } from "react";
import { type AdminCollectionFilters, type UseAdminCatalogCollectionOptions } from './catalogCollectionQuery';
import { useCatalogPage } from './useCatalogPage';

export { type AdminResponseLike } from './catalogCollectionQuery';
export function useAdminCatalogCollection<
    T extends { id: string },
    F extends AdminCollectionFilters,
    CreatePayload,
    UpdatePayload = CreatePayload,
>(
    config: UseAdminCatalogCollectionOptions<F, CreatePayload, UpdatePayload>,
    options?: Parameters<typeof useCatalogPage<T, F>>[1]
) {
    const {
        createItem, createSuccessMessage, createErrorMessage, updateItem, updateSuccessMessage,
        updateErrorMessage, deleteItem, deleteSuccessMessage, deleteErrorMessage, deleteStrategy = "filter",
    } = config;
    const page = useCatalogPage<T, F>(config, options);
    const { setItems, refresh, runAction } = page;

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
                onSuccess: refresh,
            }),
        [createErrorMessage, createItem, createSuccessMessage, refresh, runAction]
    );

    const handleUpdate = useCallback(
        async (id: string, data: UpdatePayload) =>
            runAction(() => updateItem(id, data), {
                successMessage: updateSuccessMessage,
                errorMessage: updateErrorMessage,
                onSuccess: refresh,
            }),
        [refresh, runAction, updateErrorMessage, updateItem, updateSuccessMessage]
    );

    return { ...page, handleDelete, handleCreate, handleUpdate };
}
