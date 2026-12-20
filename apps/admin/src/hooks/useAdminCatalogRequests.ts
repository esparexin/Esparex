import { catalogRequestListQuerySchema } from "@esparex/contracts";
import {
    listAdminCatalogRequests,
    approveAdminCatalogRequest,
    rejectAdminCatalogRequest,
    deleteAdminCatalogRequest,
    markAdminCatalogRequestDuplicate,
    bulkRejectAdminCatalogRequests,
    bulkMarkAdminCatalogRequestsDuplicate,
    bulkDeleteAdminCatalogRequests,
    type CatalogRequestItem,
} from "@/lib/api/catalogRequests";
import { useCatalogPage } from "./useCatalogPage";
import { useCatalogMutation } from "./useCatalogMutation";

function fetchList(query: Record<string, string | number | boolean>, options?: { signal?: AbortSignal }) {
    const { status, page, limit, q } = catalogRequestListQuerySchema.parse({
        status: query.status, page: query.page, limit: query.limit, q: query.search,
    });
    return listAdminCatalogRequests({ status, page, limit, q }, options);
}

export function useAdminCatalogRequests(options?: {
    initialFilters?: { search: string; status: string };
    initialPagination?: { page: number; limit: number };
}) {
    const {
        items: requests,
        loading,
        error,
        pagination,
        filters,
        setFilters,
        setPage,
        refresh,
        runAction,
    } = useCatalogPage<
        CatalogRequestItem,
        { search: string; status: string }
    >({
        initialFilters: options?.initialFilters || {
            search: "",
            status: "all",
        },
        fetchList,
        listErrorMessage: "Failed to fetch catalog requests",
        initialPagination: options?.initialPagination,
    });

    const { handleApprove, handleReject, handleDelete } = useCatalogMutation({
        approveFn: approveAdminCatalogRequest,
        rejectFn: (id, reason) => rejectAdminCatalogRequest(id, { rejectionReason: reason }),
        deleteFn: deleteAdminCatalogRequest,
        fetchItems: refresh,
        runAction,
        entityName: "Request",
    });

    const handleMarkDuplicate = async (id: string, duplicateOfEntityId: string) => {
        await runAction(() => markAdminCatalogRequestDuplicate(id, { duplicateOfEntityId }), {
            successMessage: "Request marked as duplicate",
            errorMessage: "Failed to mark as duplicate",
            onSuccess: refresh,
        });
    };

    const handleBulkReject = async (ids: string[], reason: string) => {
        await runAction(() => bulkRejectAdminCatalogRequests({ requestIds: ids, reason }), {
            successMessage: "Selected requests rejected",
            errorMessage: "Failed to reject selected requests",
            onSuccess: refresh,
        });
    };

    const handleBulkMarkDuplicate = async (ids: string[], duplicateOfId: string) => {
        await runAction(() => bulkMarkAdminCatalogRequestsDuplicate({ requestIds: ids, duplicateOfId }), {
            successMessage: "Selected requests marked as duplicate",
            errorMessage: "Failed to mark selected requests as duplicate",
            onSuccess: refresh,
        });
    };

    const handleBulkDelete = async (ids: string[]) => {
        await runAction(() => bulkDeleteAdminCatalogRequests({ requestIds: ids }), {
            successMessage: "Selected requests deleted",
            errorMessage: "Failed to delete selected requests",
            onSuccess: refresh,
        });
    };

    return {
        requests,
        loading,
        error,
        pagination,
        filters,
        setFilters,
        setPage,
        refresh,
        handleApprove,
        handleReject,
        handleDelete,
        handleMarkDuplicate,
        handleBulkReject,
        handleBulkMarkDuplicate,
        handleBulkDelete,
    };
}
