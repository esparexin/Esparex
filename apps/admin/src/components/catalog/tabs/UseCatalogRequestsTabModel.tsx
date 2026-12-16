"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useAdminCatalogRequests } from "@/hooks/useAdminCatalogRequests";
import { useAdminQuerySync } from "@/hooks/useAdminQuerySync";
import { normalizeSearchParamValue, parsePositiveIntParam } from "@/lib/urlSearchParams";
import { useCatalogRequestsBulkActions } from "./useCatalogRequestsBulkActions";

const REQUEST_STATUS_VALUES = new Set(["all", "pending", "approved", "rejected", "duplicate", "merged", "resolved"]);

const normalizeRequestStatusParam = (value: string | null) =>
  value && REQUEST_STATUS_VALUES.has(value) ? value : "all";

export function useCatalogRequestsTabModel() {

  const searchParams = useSearchParams();
  const initialSearch = normalizeSearchParamValue(searchParams.get("q") ?? searchParams.get("search"));
  const initialStatus = normalizeRequestStatusParam(searchParams.get("status"));
  const initialPage = parsePositiveIntParam(searchParams.get("page"), 1);

  const [searchInput, setSearchInput] = useState(initialSearch);

  const {
    requests,
    loading,
    error,
    handleApprove,
    handleReject,
    handleDelete,
    handleBulkReject,
    handleBulkMarkDuplicate,
    handleBulkDelete,
    pagination,
  } = useAdminCatalogRequests({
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

  const {
    rejectingRequest,
    setRejectingRequest,
    rejectionReason,
    setRejectionReason,
    isRejecting,
    deletingRequest,
    setDeletingRequest,
    isDeletingRequest,
    selectedIds,
    bulkRejectOpen,
    setBulkRejectOpen,
    bulkRejectionReason,
    setBulkRejectionReason,
    isBulkRejecting,
    bulkDuplicateOpen,
    setBulkDuplicateOpen,
    bulkDeleteOpen,
    setBulkDeleteOpen,
    isBulkDeleting,
    searchQuery,
    setSearchQuery,
    searchResults,
    searching,
    selectedTargetId,
    setSelectedTargetId,
    isBulkDuplicating,
    requestType,
    headerCheckedState,
    onToggleSelectAll,
    onToggleSelect,
    openBulkReject,
    openBulkDuplicate,
    openBulkDelete,
    confirmReject,
    confirmBulkReject,
    confirmBulkDuplicate,
    confirmSingleDelete,
    confirmBulkDelete,
  } = useCatalogRequestsBulkActions({
    requests,
    handleReject,
    handleBulkReject,
    handleBulkMarkDuplicate,
    handleDelete,
    handleBulkDelete,
  });

  const bulkActions = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={openBulkReject}
        className="rounded-lg bg-warning px-3 py-2 text-caption font-semibold text-white hover:bg-warning-dark transition-all shadow-sm cursor-pointer"
      >
        Quick Reject
      </button>
      <button
        type="button"
        onClick={openBulkDuplicate}
        className="rounded-lg bg-primary px-3 py-2 text-caption font-semibold text-primary-foreground hover:bg-primary/90 transition-all shadow-sm cursor-pointer"
      >
        Quick Duplicate
      </button>
      <button
        type="button"
        onClick={openBulkDelete}
        className="rounded-lg bg-destructive px-3 py-2 text-caption font-semibold text-destructive-foreground hover:bg-destructive/90 transition-all shadow-sm cursor-pointer"
      >
        Quick Delete
      </button>
    </div>
  );

    return {
        initialStatus, searchInput, setSearchInput, requests, loading, error, handleApprove, pagination,
        replaceQueryState, rejectingRequest, setRejectingRequest, rejectionReason, setRejectionReason,
        isRejecting, deletingRequest, setDeletingRequest, isDeletingRequest, selectedIds,
        bulkRejectOpen, setBulkRejectOpen, bulkRejectionReason, setBulkRejectionReason, isBulkRejecting,
        bulkDuplicateOpen, setBulkDuplicateOpen, bulkDeleteOpen, setBulkDeleteOpen, isBulkDeleting,
        searchQuery, setSearchQuery, searchResults, searching, selectedTargetId, setSelectedTargetId,
        isBulkDuplicating, requestType, headerCheckedState, onToggleSelectAll, onToggleSelect,
        confirmReject, confirmBulkReject, confirmBulkDuplicate, confirmSingleDelete, confirmBulkDelete,
        bulkActions,
    };
}
