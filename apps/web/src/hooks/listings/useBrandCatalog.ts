"use client";
import { useCallback } from "react";
import { type Brand, type DeviceModel } from "@/lib/api/user/masterData";
import logger from "@/lib/logger";
import { useCatalogLoaders } from './useCatalogLoaders';
import { useBrandQueries } from './useBrandQueries';

// 10 minutes

// P4: single merge owner (was mergeBrandIntoList/mergeModelIntoList duplicates).
function mergeNamedEntityIntoList<T extends { id: string; _id?: string; name: string }>(
    list: T[],
    entity: T
): T[] {
    const existingIndex = list.findIndex(
        (item) =>
            item.id === entity.id ||
            item._id === entity.id ||
            item.name.toLowerCase() === entity.name.toLowerCase()
    );
    let updated: T[];
    if (existingIndex >= 0) {
        updated = [...list];
        updated[existingIndex] = { ...updated[existingIndex], ...entity, _id: entity.id };
    } else {
        updated = [...list, { ...entity, _id: entity.id }];
    }
    return updated.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
}

export function useBrandCatalog(...args: Parameters<typeof useCatalogLoaders>) {
    const catalogLoadersState = useCatalogLoaders(...args);
    const brandQueriesState = useBrandQueries(catalogLoadersState);
    const {
        queryClient, activeCategoryId, modelSearch, loadBrandsForCategory,
        loadModelsForBrand,
    } = catalogLoadersState;
    const { brandsQuery, modelsQuery, brandMap, availableBrands, availableModels, availableSizes } = brandQueriesState;

    /**
     * Manual refresh preserving original API contract.
     */
    const refreshBrands = useCallback(async () => {
        if (!activeCategoryId) {
            return;
        }

        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: [
                    "catalog",
                    "brands",
                    activeCategoryId,
                ],
            }),
            queryClient.invalidateQueries({
                queryKey: [
                    "catalog",
                    "screen-sizes",
                    activeCategoryId,
                ],
            }),
        ]);
    }, [activeCategoryId, queryClient]);

    /**
     * Reconciles brand visibility in the React Query cache.
     * Attempts to invalidate and await refetching; if synchronization encounters network/transport errors
     * (timeout, cancellation, offline, transient 5xx), falls back to safely merging into the cache preserving alphabetical ordering.
     */
    const ensureBrandVisible = useCallback(
        async (entity: { id: string; name: string }) => {
            if (!activeCategoryId) return;
            const queryKey = ["catalog", "brands", activeCategoryId];
            try {
                // First merge optimistically so visibility is immediate and normalized
                queryClient.setQueryData<Brand[]>(queryKey, (oldData = []) => mergeNamedEntityIntoList(oldData, entity));
                // Then invalidate to ensure server consistency
                await queryClient.invalidateQueries({ queryKey });
            } catch (error) {
                logger.warn(`[Catalog] ensureBrandVisible refetch failed or timed out, retaining merged cache:`, error);
                queryClient.setQueryData<Brand[]>(queryKey, (oldData = []) => mergeNamedEntityIntoList(oldData, entity));
            }
        },
        [activeCategoryId, queryClient]
    );

    /**
     * Reconciles device model visibility in the React Query cache for the active brand.
     * Attempts to invalidate and await refetching; if synchronization encounters network/transport errors,
     * falls back to safely merging into the cache preserving alphabetical ordering.
     */
    const ensureModelVisible = useCallback(
        async (entity: { id: string; name: string; brandId: string }) => {
            if (!activeCategoryId || !entity.brandId) return;
            const queryKey = [
                "catalog",
                "models",
                activeCategoryId,
                entity.brandId,
                modelSearch,
            ];
            try {
                // First merge optimistically so visibility is immediate and normalized
                queryClient.setQueryData<DeviceModel[]>(queryKey, (oldData = []) => mergeNamedEntityIntoList(oldData, { ...entity, categoryId: activeCategoryId }));
                // Then invalidate to ensure server consistency
                await queryClient.invalidateQueries({ queryKey });
            } catch (error) {
                logger.warn(`[Catalog] ensureModelVisible refetch failed or timed out, retaining merged cache:`, error);
                queryClient.setQueryData<DeviceModel[]>(queryKey, (oldData = []) => mergeNamedEntityIntoList(oldData, { ...entity, categoryId: activeCategoryId }));
            }
        },
        [activeCategoryId, modelSearch, queryClient]
    );

    const isLoadingBrands = brandsQuery.isLoading || brandsQuery.isFetching;
    const isLoadingModels = modelsQuery.isLoading || modelsQuery.isFetching;

    return {
        brandMap,
        availableBrands,
        availableModels,
        availableSizes,
        activeCategoryId,
        brandsError: brandsQuery.error?.message ?? null,
        isLoadingBrands,
        isLoadingModels,
        loadBrandsForCategory,
        loadModelsForBrand,
        refreshBrands,
        ensureBrandVisible,
        ensureModelVisible,
    };
}
