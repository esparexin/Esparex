"use client";
import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ListingCategory } from "@/types/listing";
import { sanitizeMongoObjectId } from "@esparex/shared";

interface UseBrandCatalogProps {
    categoryMap: Record<string, ListingCategory>;
    onError?: (msg: string) => void;
    includeScreenSizes?: boolean;
}

export function useCatalogLoaders({
    categoryMap,
    onError,
    includeScreenSizes = true,
}: UseBrandCatalogProps) {

    const queryClient = useQueryClient();

    const [activeCategoryId, setActiveCategoryId] = useState<string>("");
    const [brandsError, setBrandsError] = useState<string | null>(null);

    const [selectedBrandId, setSelectedBrandId] = useState<string>("");
    const [modelSearch, setModelSearch] = useState<string>("");

    /**
     * Preserve existing imperative API contract.
     * Consumers still call loadBrandsForCategory().
     * React Query handles the actual fetching and caching.
     */
    const loadBrandsForCategory = useCallback(
        async (categoryId: string) => {
            const normalizedCategoryId =
                sanitizeMongoObjectId(categoryId) || categoryId?.trim() || "";

            if (!normalizedCategoryId) {
                setActiveCategoryId("");
                setSelectedBrandId("");
                setModelSearch("");
                setBrandsError(null);
                return;
            }

            setActiveCategoryId(normalizedCategoryId);
            setSelectedBrandId("");
            setModelSearch("");
            setBrandsError(null);
        },
        []
    );

    /**
     * Preserve existing imperative API contract.
     * Consumers still call loadModelsForBrand().
     * React Query handles the actual fetching and caching.
     *
     * CATEGORY OWNERSHIP RULE: activeCategoryId is owned exclusively by
     * loadBrandsForCategory(). This function MUST NOT override activeCategoryId
     * even when a categoryId param is provided. The model query key already
     * includes activeCategoryId, ensuring models are always scoped to the
     * category that was last set by loadBrandsForCategory.
     *
     * The categoryId param is accepted for callers that pass it
     * (such as ModelSearchSelect), but it is ignored for state mutation purposes.
     */
    const loadModelsForBrand = useCallback(
        async (
            brandId?: string,
            _categoryId?: string,
            search?: string
        ) => {
            const normalizedBrandId =
                sanitizeMongoObjectId(brandId) || brandId?.trim() || "";

            if (!normalizedBrandId) {
                setSelectedBrandId("");
                setModelSearch("");
                return;
            }

            setSelectedBrandId(normalizedBrandId);
            setModelSearch(search ?? "");
        },
        []
    );

    return {
        categoryMap, onError, includeScreenSizes, queryClient, activeCategoryId, brandsError,
        setBrandsError, selectedBrandId, modelSearch, loadBrandsForCategory, loadModelsForBrand,
    };
}
