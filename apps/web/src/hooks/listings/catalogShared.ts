"use client";

import { getCategoryIcon } from "@/lib/browse/getCategoryIcon";
import type { Category } from "@/lib/api/user/categories";
import type { ListingCategory } from "@/types/listing";
import { LISTING_TYPE, ListingTypeValue } from "@esparex/contracts";
import type { CategoryFilter } from "@esparex/contracts";

export interface CategorySchemaType {
    categoryId: string;
    categoryName: string;
    filters: CategoryFilter[];
}

export const buildDynamicCategories = (
    categories: Category[],
    listingType: ListingTypeValue
): ListingCategory[] => {
    return categories
        .filter((category) => {
            const types = category.listingType || [];
            return types.includes(listingType);
        })
        .map((category) => ({
            id: String(category.id || (category as { _id?: string })._id || ""),
            name: category.name,
            slug: category.slug || "",
            icon: getCategoryIcon(category.icon || category.name || category.slug),
            hasScreenSizes: Boolean(category.hasScreenSizes),
            supportsSpareParts: Boolean(category.listingType?.includes(LISTING_TYPE.SPARE_PART)),
            listingType: category.listingType || [],
            serviceSelectionMode: category.serviceSelectionMode as "single" | "multi",
        }));
};
