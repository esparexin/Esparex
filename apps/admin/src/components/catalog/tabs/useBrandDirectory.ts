"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAdminBrands } from "@/hooks/useAdminBrands";
import { useAdminCategories } from "@/hooks/useAdminCategories";
import { categorySupportsAds, useAssignableCategories } from "@/hooks/useAssignableCategories";
import { AdminApiError } from "@/lib/api/adminClient";
import { useCatalogTabState } from "@/hooks/useCatalogTabState";
import { toCategoryOptions } from "@/components/catalog/catalogDomainUtils";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { Brand } from "@esparex/contracts";

export function useBrandDirectory() {

    const searchParams = useSearchParams();
    const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
    const initialCategoryId = normalizeSearchParamValue(searchParams.get("categoryId")) || "all";
    const initialStatus = normalizeSearchParamValue(searchParams.get("status")) || "all";
    const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

    const {
        brands,
        loading,
        error,
        handleDelete,
        handleCreate,
        handleUpdate,
        pagination,
        handleToggleStatus,
        handleApprove,
        handleReject
    } = useAdminBrands({
        initialFilters: { search: initialSearch, categoryId: initialCategoryId, status: initialStatus },
        initialPagination: { page: initialPage, limit: 20 },
    });

    const {
        searchInput, setSearchInput,
        deletingItem: deletingBrand, setDeletingItem: setDeletingBrand,
        isDeleting, setIsDeleting, closeDelete,
        rejectingItem: rejectingBrand, setRejectingItem: setRejectingBrand,
        rejectionReason, setRejectionReason, isRejecting, setIsRejecting, closeReject,
        replaceQueryState
    } = useCatalogTabState<Brand>({
        totalPages: pagination.totalPages,
        loading,
        initialSearch,
        initialCategoryId,
        initialStatus,
        initialPage
    });

    const [deleteError, setDeleteError] = useState<{
        message: string;
        details?: {
            models?: number;
            listings?: number;
            spareParts?: number;
            screenSizes?: number;
            smartAlerts?: number;
        };
    } | null>(null);

    const confirmDelete = async () => {
        if (!deletingBrand) return;
        setIsDeleting(true);
        setDeleteError(null);
        await handleDelete(deletingBrand.id, {
            onSuccess: () => {
                setDeletingBrand(null);
                setDeleteError(null);
                setIsDeleting(false);
            },
            onError: (error: unknown) => {
                setIsDeleting(false);
                if (error instanceof AdminApiError) {
                    const payload = error.payload;
                    setDeleteError({
                        message: payload.error || error.message || "Failed to delete brand.",
                        details: payload.details as {
                            models?: number;
                            listings?: number;
                            spareParts?: number;
                            screenSizes?: number;
                            smartAlerts?: number;
                        },
                    });
                } else {
                    setDeleteError({
                        message: error instanceof Error ? error.message : "An unexpected error occurred.",
                    });
                }
            }
        });
    };

    const confirmReject = async () => {
        if (!rejectingBrand || !rejectionReason.trim()) return;
        setIsRejecting(true);
        await handleReject(rejectingBrand.id, rejectionReason.trim());
        setIsRejecting(false);
        setRejectingBrand(null);
        setRejectionReason("");
    };

    const { categories } = useAdminCategories();
    const { assignableCategories, assignableCategoryIdSet } = useAssignableCategories(
        categories,
        categorySupportsAds
    );
    const categoryOptions = toCategoryOptions(assignableCategories);

    const [archivedCategoryCount, setArchivedCategoryCount] = useState(0);

    return {
        initialCategoryId, initialStatus, brands, loading, error, handleCreate, handleUpdate,
        pagination, handleToggleStatus, handleApprove, searchInput, setSearchInput, deletingBrand,
        setDeletingBrand, isDeleting, closeDelete, rejectingBrand, setRejectingBrand, rejectionReason,
        setRejectionReason, isRejecting, closeReject, replaceQueryState, deleteError, setDeleteError,
        confirmDelete, confirmReject, categories, assignableCategoryIdSet, categoryOptions,
        archivedCategoryCount, setArchivedCategoryCount,
    };
}
