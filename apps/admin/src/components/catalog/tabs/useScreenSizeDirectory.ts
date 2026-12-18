"use client";
import { useSearchParams } from "next/navigation";
import { useAdminCategories } from "@/hooks/useAdminCategories";
import { useAdminScreenSizes } from "@/hooks/useAdminScreenSizes";
import type { ScreenSize } from "@esparex/contracts";
import { useAssignableCategories } from "@/hooks/useAssignableCategories";
import { useCatalogTabState } from "@/hooks/useCatalogTabState";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { toCategoryOptions } from "@/components/catalog/catalogDomainUtils";

export function useScreenSizeDirectory() {

    const searchParams = useSearchParams();
    const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
    const initialCategoryId = normalizeSearchParamValue(searchParams.get("categoryId")) || "all";
    const initialStatus = normalizeSearchParamValue(searchParams.get("status")) || "all";
    const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

    const { categories } = useAdminCategories();
    const {
        screenSizes,
        loading,
        error,
        pagination,
        handleDelete,
        handleCreate,
        handleUpdate,
        handleToggleStatus
    } = useAdminScreenSizes({
        initialFilters: {
            search: initialSearch,
            categoryId: initialCategoryId,
            status: initialStatus,
        },
        initialPagination: { page: 1, limit: 20 },
    });

    const {
        searchInput, setSearchInput,
        deletingItem: deletingScreenSize, setDeletingItem: setDeletingScreenSize,
        isDeleting, setIsDeleting, closeDelete, replaceQueryState
    } = useCatalogTabState<ScreenSize>({
        totalPages: pagination.totalPages,
        loading,
        initialSearch,
        initialCategoryId,
        initialStatus,
        initialPage
    });

    const confirmDelete = async () => {
        if (!deletingScreenSize) return;
        setIsDeleting(true);
        const success = await handleDelete(deletingScreenSize.id);
        setIsDeleting(false);
        if (success) setDeletingScreenSize(null);
    };

    const { assignableCategories } = useAssignableCategories(
        categories,
        (cat) => cat.hasScreenSizes === true
    );
    const categoryOptions = toCategoryOptions(assignableCategories);

    return {
        initialCategoryId, initialStatus, categories, screenSizes, loading, error, pagination,
        handleCreate, handleUpdate, handleToggleStatus, searchInput, setSearchInput, deletingScreenSize,
        setDeletingScreenSize, isDeleting, closeDelete, replaceQueryState, confirmDelete,
        categoryOptions,
    };
}
