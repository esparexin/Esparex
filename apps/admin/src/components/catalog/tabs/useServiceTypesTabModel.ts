"use client";
import { useSearchParams } from "next/navigation";
import { useCatalogTabState } from "@/hooks/useCatalogTabState";
import { useAdminCategories } from "@/hooks/useAdminCategories";
import { useAdminServiceTypes, type ServiceType } from "@/hooks/useAdminServiceTypes";
import { categorySupportsServices, useAssignableCategories } from "@/hooks/useAssignableCategories";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { toCategoryOptions } from "@/components/catalog/catalogDomainUtils";

export function useServiceTypesTabModel() {

    const searchParams = useSearchParams();
    const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
    const initialCategoryId = normalizeSearchParamValue(searchParams.get("categoryId")) || "all";
    const initialStatus = normalizeSearchParamValue(searchParams.get("status")) || "all";
    const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

    const { categories } = useAdminCategories();
    const {
        serviceTypes,
        loading,
        error,
        pagination,
        handleToggleStatus,
        handleDelete,
        handleCreate,
        handleUpdate,
    } = useAdminServiceTypes({
        initialFilters: {
            search: initialSearch,
            categoryId: initialCategoryId,
            status: initialStatus,
        },
        initialPagination: { page: 1, limit: 20 },
    });

    const {
        searchInput, setSearchInput,
        deletingItem: deletingServiceType, setDeletingItem: setDeletingServiceType,
        isDeleting, setIsDeleting, closeDelete, replaceQueryState
    } = useCatalogTabState<ServiceType>({
        totalPages: pagination.totalPages,
        loading,
        initialSearch,
        initialCategoryId,
        initialStatus,
        initialPage
    });

    const confirmDelete = async () => {
        if (!deletingServiceType) return;
        setIsDeleting(true);
        const success = await handleDelete(deletingServiceType.id);
        setIsDeleting(false);
        if (success) setDeletingServiceType(null);
    };

    const { assignableCategories } = useAssignableCategories(
        categories,
        categorySupportsServices
    );
    const categoryOptions = toCategoryOptions(assignableCategories);

    return {
        initialCategoryId, initialStatus, categories, serviceTypes, loading, error, pagination,
        handleToggleStatus, handleCreate, handleUpdate, searchInput, setSearchInput,
        deletingServiceType, setDeletingServiceType, isDeleting, closeDelete, replaceQueryState,
        confirmDelete, categoryOptions,
    };
}
