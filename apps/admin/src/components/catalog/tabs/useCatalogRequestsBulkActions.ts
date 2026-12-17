"use client";
import { showAdminPopup } from "@/lib/popup/popupEvents";
import { useCatalogSelectionDialogs } from './useCatalogSelectionDialogs';

export function useCatalogRequestsBulkActions(...args: Parameters<typeof useCatalogSelectionDialogs>) {
    const catalogSelectionDialogsState = useCatalogSelectionDialogs(...args);
    const {
        handleReject, handleBulkReject, handleBulkMarkDuplicate, handleDelete, handleBulkDelete,
        rejectingRequest, setRejectingRequest, rejectionReason, setRejectionReason, isRejecting,
        setIsRejecting, deletingRequest, setDeletingRequest, isDeletingRequest, setIsDeletingRequest,
        selectedIds, setSelectedIds, headerCheckedState, onToggleSelectAll, onToggleSelect,
        bulkRejectOpen, setBulkRejectOpen, bulkRejectionReason, setBulkRejectionReason, isBulkRejecting,
        setIsBulkRejecting, bulkDeleteOpen, setBulkDeleteOpen, isBulkDeleting, setIsBulkDeleting,
        bulkDuplicateOpen, setBulkDuplicateOpen, isBulkDuplicating, setIsBulkDuplicating, requestType,
        searchQuery, setSearchQuery, searchResults, searching, selectedTargetId, setSelectedTargetId,
        resetSearch,
    } = catalogSelectionDialogsState;

  const confirmReject = async () => {
    if (!rejectingRequest || !rejectionReason.trim()) return;
    setIsRejecting(true);
    await handleReject(rejectingRequest.id, rejectionReason.trim());
    setIsRejecting(false);
    setRejectingRequest(null);
    setRejectionReason("");
  };

  const confirmBulkReject = async () => {
    if (selectedIds.length === 0 || !bulkRejectionReason.trim()) return;
    setIsBulkRejecting(true);
    try {
      await handleBulkReject(selectedIds, bulkRejectionReason.trim());
      setSelectedIds([]);
      setBulkRejectOpen(false);
    } catch (e) {
      showAdminPopup({
        type: "error",
        title: "Bulk Reject Failed",
        message: e instanceof Error ? e.message : "Unable to reject selected requests.",
      });
    } finally {
      setIsBulkRejecting(false);
    }
  };

  const confirmBulkDuplicate = async () => {
    if (selectedIds.length === 0 || !selectedTargetId) return;
    setIsBulkDuplicating(true);
    try {
      await handleBulkMarkDuplicate(selectedIds, selectedTargetId);
      setSelectedIds([]);
      setBulkDuplicateOpen(false);
    } catch (e) {
      showAdminPopup({
        type: "error",
        title: "Mark Duplicate Failed",
        message: e instanceof Error ? e.message : "Unable to mark selected requests as duplicate.",
      });
    } finally {
      setIsBulkDuplicating(false);
    }
  };

  const confirmSingleDelete = async () => {
    if (!deletingRequest || !handleDelete) return;
    setIsDeletingRequest(true);
    try {
      await handleDelete(deletingRequest.id);
      setDeletingRequest(null);
    } catch (e) {
      showAdminPopup({
        type: "error",
        title: "Delete Failed",
        message: e instanceof Error ? e.message : "Unable to delete request.",
      });
    } finally {
      setIsDeletingRequest(false);
    }
  };

  const confirmBulkDelete = async () => {
    if (selectedIds.length === 0 || !handleBulkDelete) return;
    setIsBulkDeleting(true);
    try {
      await handleBulkDelete(selectedIds);
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } catch (e) {
      showAdminPopup({
        type: "error",
        title: "Bulk Delete Failed",
        message: e instanceof Error ? e.message : "Unable to delete selected requests.",
      });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  return {
    rejectingRequest,
    setRejectingRequest,
    rejectionReason,
    setRejectionReason,
    isRejecting,
    deletingRequest,
    setDeletingRequest,
    isDeletingRequest,
    selectedIds,
    setSelectedIds,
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
    openBulkReject: () => {
      setBulkRejectionReason("");
      setBulkRejectOpen(true);
    },
    openBulkDuplicate: () => {
      resetSearch();
      setBulkDuplicateOpen(true);
    },
    openBulkDelete: () => setBulkDeleteOpen(true),
    confirmReject,
    confirmBulkReject,
    confirmBulkDuplicate,
    confirmSingleDelete,
    confirmBulkDelete,
  };
}
