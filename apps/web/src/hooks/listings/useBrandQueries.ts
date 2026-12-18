"use client";
import { useQuery } from "@tanstack/react-query";
import { getBrands, getModels, getScreenSizes, type Brand } from "@/lib/api/user/masterData";
import logger from "@/lib/logger";
import { normalizeScreenSizeOptions } from "./catalogShared";
import { useCatalogLoaders } from './useCatalogLoaders';

const BRANDS_STALE_TIME = 10 * 60 * 1000;

// 10 minutes
const MODELS_STALE_TIME = 5 * 60 * 1000;

// 5 minutes
const SCREEN_SIZES_STALE_TIME = 10 * 60 * 1000;

export function useBrandQueries(catalogLoadersState: ReturnType<typeof useCatalogLoaders>) {
    const {
        categoryMap, onError, includeScreenSizes, activeCategoryId, setBrandsError, selectedBrandId,
        modelSearch,
    } = catalogLoadersState;

    /**
     * Determine if this category supports screen sizes.
     */
    const category = activeCategoryId
        ? categoryMap[activeCategoryId]
        : undefined;

    const shouldLoadScreenSizes =
        includeScreenSizes &&
        Boolean(activeCategoryId) &&
        Boolean(category?.hasScreenSizes);

    /**
     * Brands Query
     * Shared cache + automatic request deduplication.
     */
    const brandsQuery = useQuery({
        queryKey: ["catalog", "brands", activeCategoryId],
        enabled: Boolean(activeCategoryId),
        staleTime: BRANDS_STALE_TIME,
        gcTime: BRANDS_STALE_TIME,
        queryFn: async () => {
            try {
                return await getBrands(activeCategoryId);
            } catch (error) {
                const message =
                    error instanceof Error
                        ? error.message
                        : "Failed to load brands";

                logger.error(
                    `[Catalog] Failed to load brands for ${activeCategoryId}:`,
                    error
                );

                setBrandsError(message);
                onError?.(message);
                throw error;
            }
        },
    });

    /**
     * Screen Sizes Query
     */
    const screenSizesQuery = useQuery({
        queryKey: ["catalog", "screen-sizes", activeCategoryId],
        enabled: shouldLoadScreenSizes,
        staleTime: SCREEN_SIZES_STALE_TIME,
        gcTime: SCREEN_SIZES_STALE_TIME,
        queryFn: async () => {
            const sizes = await getScreenSizes(activeCategoryId);
            return normalizeScreenSizeOptions(sizes);
        },
    });

    /**
     * Models Query
     * Includes search term in query key.
     */
    const modelsQuery = useQuery({
        queryKey: [
            "catalog",
            "models",
            activeCategoryId,
            selectedBrandId,
            modelSearch,
        ],
        enabled: Boolean(selectedBrandId),
        staleTime: MODELS_STALE_TIME,
        gcTime: MODELS_STALE_TIME,
        queryFn: async () => {
            try {
                return await getModels(
                    selectedBrandId,
                    activeCategoryId || undefined,
                    modelSearch || undefined
                );
            } catch (error) {
                logger.error(
                    `[Catalog] Failed to load models for brand ${selectedBrandId}:`,
                    error
                );

                onError?.("Failed to load models");
                throw error;
            }
        },
    });

    /**
     * Derived outputs preserving original API contract.
     */
    const brandsData = brandsQuery.data ?? [];

    const brandMap: Record<string, Brand> = {};
    for (const brand of brandsData) {
        brandMap[brand.name] = brand;
    }

    const availableBrands = brandsData.map(
        (brand) => brand.name
    );

    const availableModels = modelsQuery.data ?? [];

    const availableSizes = shouldLoadScreenSizes
        ? screenSizesQuery.data ?? []
        : [];

    return { brandsQuery, modelsQuery, brandMap, availableBrands, availableModels, availableSizes };
}
