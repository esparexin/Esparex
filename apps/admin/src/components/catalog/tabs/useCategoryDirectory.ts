"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { LISTING_TYPE } from "@esparex/contracts";
import type { ListingTypeValue } from "@esparex/contracts";
import { useAdminCategories } from "@/hooks/useAdminCategories";
import { useAdminQuerySync } from "@/hooks/useAdminQuerySync";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { Category } from "@esparex/contracts";

export type CategoryFormData = {
    name: string;
    isActive: boolean;
    hasScreenSizes: boolean;
    listingType: ListingTypeValue[];
    _editingId?: string;
    _editingSlug?: string;
};

const CATEGORY_STATUS_VALUES = new Set(["all", "active", "inactive", "live"]);

const normalizeCategoryStatusParam = (value: string | null) =>
    value && CATEGORY_STATUS_VALUES.has(value) ? value : "all";

export const isListingTypeValue = (value: string): value is ListingTypeValue =>
    ([LISTING_TYPE.AD, LISTING_TYPE.SERVICE, LISTING_TYPE.SPARE_PART] as string[]).includes(value);

export const listingTypeOptions: Array<{ value: ListingTypeValue; label: string }> = [
    { value: LISTING_TYPE.AD, label: "Device Listings" },
    { value: LISTING_TYPE.SERVICE, label: "Service Listings" },
    { value: LISTING_TYPE.SPARE_PART, label: "Spare Part Listings" },
];

export const deriveSlug = (name: string) =>
    name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

export function useCategoryDirectory() {

    const searchParams = useSearchParams();
    const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
    const initialStatus = normalizeCategoryStatusParam(searchParams.get("status"));
    const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

    const [searchInput, setSearchInput] = useState(initialSearch);
    const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const {
        categories,
        loading,
        error,
        handleToggleStatus,
        handleDelete,
        handleCreate,
        handleUpdate,
        pagination,
        isTogglingId,
    } = useAdminCategories({
        initialFilters: {
            search: initialSearch,
            status: initialStatus,
        },
        initialPagination: {
            page: initialPage,
            limit: 20,
        },
    });

    const { replaceQueryState } = useAdminQuerySync({
        searchInput,
        initialSearch,
        loading,
        initialPage,
        totalPages: pagination.totalPages,
    });

    const confirmDelete = async () => {
        if (!deletingCategory) return;
        setIsDeleting(true);
        await handleDelete(deletingCategory.id);
        setIsDeleting(false);
        setDeletingCategory(null);
    };

    return {
        initialStatus, searchInput, setSearchInput, deletingCategory, setDeletingCategory, isDeleting,
        categories, loading, error, handleToggleStatus, handleCreate, handleUpdate, pagination,
        isTogglingId, replaceQueryState, confirmDelete,
    };
}
