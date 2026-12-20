"use client";

import { useEffect, useMemo } from "react";
import logger from "@/lib/logger";
import { ListingTypeValue } from "@esparex/contracts";
import { useCategoriesQuery } from "@/hooks/queries/useCategoriesQuery";
import { buildDynamicCategories } from "./catalogShared";

interface UseListingCategoriesProps {
    listingType: ListingTypeValue;
    onError?: (msg: string) => void;
}

export function useListingCategories({ listingType, onError }: UseListingCategoriesProps) {
    const { data: categories = [], error: categoriesError, isFetching, refetch } = useCategoriesQuery();

    const dynamicCategories = useMemo(
        () => buildDynamicCategories(categories, listingType),
        [categories, listingType]
    );

    const categoryMap = useMemo(
        () => Object.fromEntries(dynamicCategories.map((category) => [category.id, category])),
        [dynamicCategories]
    );

    useEffect(() => {
        if (!categoriesError) return;
        logger.error(`[Catalog] Failed to load categories for ${listingType}`, categoriesError);
        onError?.("Unable to load categories. Please refresh or try again.");
    }, [categoriesError, listingType, onError]);

    return {
        dynamicCategories,
        categoryMap,
        categoriesLoading: isFetching,
        retryCategories: refetch,
    };
}
