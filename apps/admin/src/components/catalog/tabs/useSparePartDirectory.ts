"use client";
import { LISTING_TYPE } from "@esparex/contracts";
import { useAdminCategories } from "@/hooks/useAdminCategories";
import { useCatalogTabState } from "@/hooks/useCatalogTabState";
import { useAdminSpareParts } from "@/hooks/useAdminSparePartCatalog";
import { categorySupportsSpareParts, useAssignableCategories } from "@/hooks/useAssignableCategories";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { SparePart } from "@esparex/contracts";
import { useSearchParams } from "next/navigation";

export type SparePartFormData = {
    name: string;
    categoryIds: string[];
    listingType: ("ad" | "spare_part")[];
    isActive: boolean;
    sortOrder: number;
};

const VALID_IS_ACTIVE_VALUES = new Set(["all", "true", "false"]);

const VALID_SPARE_PART_LISTING_TYPES = new Set<string>([LISTING_TYPE.AD, LISTING_TYPE.SPARE_PART]);

const normalizeActiveParam = (value: string | null) =>
    value && VALID_IS_ACTIVE_VALUES.has(value) ? value : "all";

const normalizeCategoryParam = (value: string | null) => normalizeSearchParamValue(value) || "all";

export const isSparePartListingType = (value: string): value is "ad" | "spare_part" =>
    VALID_SPARE_PART_LISTING_TYPES.has(value);

export function useSparePartDirectory() {

    const searchParams = useSearchParams();
    const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
    const initialCategoryId = normalizeCategoryParam(searchParams.get("categoryId"));
    const initialIsActive = normalizeActiveParam(searchParams.get("isActive"));
    const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

    const {
        parts,
        loading,
        error,
        handleDelete,
        handleCreate,
        handleUpdate,
        pagination,
        toggleStatus,
        isTogglingId,
    } = useAdminSpareParts({
        initialFilters: {
            search: initialSearch,
            categoryId: initialCategoryId,
            isActive: initialIsActive,
        },
        initialPagination: {
            page: initialPage,
            limit: 20,
        },
    });

    const { categories } = useAdminCategories({ initialPagination: { limit: 500 } });
    const {
        assignableCategories: assignableSpareCategories,
        assignableCategoryIdSet: assignableSpareCategoryIds,
    } = useAssignableCategories(categories, categorySupportsSpareParts);

    const {
        searchInput,
        setSearchInput,
        deletingItem,
        setDeletingItem,
        isDeleting,
        setIsDeleting,
        replaceQueryState,
    } = useCatalogTabState<SparePart>({
        totalPages: pagination.totalPages,
        loading,
        initialSearch,
        initialCategoryId,
        initialStatus: initialIsActive,
        initialPage,
    });

    const confirmDelete = async () => {
        if (!deletingItem) return;
        setIsDeleting(true);
        const success = await handleDelete(deletingItem.id);
        setIsDeleting(false);
        if (success) setDeletingItem(null);
    };

    return {
        initialCategoryId, initialIsActive, parts, loading, error, handleCreate, handleUpdate,
        pagination, toggleStatus, isTogglingId, categories, assignableSpareCategories,
        assignableSpareCategoryIds, searchInput, setSearchInput, deletingItem, setDeletingItem,
        isDeleting, replaceQueryState, confirmDelete,
    };
}
