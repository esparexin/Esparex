"use client";
import { useState } from "react";
import type { CatalogRequestItem } from "@/lib/api/catalogRequests";
import { useCatalogRequestsBulkSearch } from "./useCatalogRequestsBulkSearch";
import { useCatalogRequestsSelection } from "./useCatalogRequestsSelection";

interface UseCatalogRequestsBulkActionsParams {
  requests: CatalogRequestItem[];
  handleReject: (id: string, reason: string) => Promise<void>;
  handleBulkReject: (ids: string[], reason: string) => Promise<void>;
  handleBulkMarkDuplicate: (ids: string[], targetId: string) => Promise<void>;
  handleDelete?: (id: string) => Promise<void>;
  handleBulkDelete?: (ids: string[]) => Promise<void>;
}

export function useCatalogSelectionDialogs({
  requests,
  handleReject,
  handleBulkReject,
  handleBulkMarkDuplicate,
  handleDelete,
  handleBulkDelete,
}: UseCatalogRequestsBulkActionsParams) {

  const [rejectingRequest, setRejectingRequest] = useState<CatalogRequestItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isRejecting, setIsRejecting] = useState(false);

  const [deletingRequest, setDeletingRequest] = useState<CatalogRequestItem | null>(null);
  const [isDeletingRequest, setIsDeletingRequest] = useState(false);

  const { selectedIds, setSelectedIds, headerCheckedState, onToggleSelectAll, onToggleSelect } =
    useCatalogRequestsSelection(requests);

  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);
  const [bulkRejectionReason, setBulkRejectionReason] = useState("");
  const [isBulkRejecting, setIsBulkRejecting] = useState(false);

  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const [bulkDuplicateOpen, setBulkDuplicateOpen] = useState(false);
  const [isBulkDuplicating, setIsBulkDuplicating] = useState(false);

  const firstSelectedId = selectedIds[0];
  const firstSelectedRequest = requests.find((r) => r.id === firstSelectedId);
  const requestType = firstSelectedRequest?.requestType || "brand";

  const { searchQuery, setSearchQuery, searchResults, searching, selectedTargetId, setSelectedTargetId, resetSearch } =
    useCatalogRequestsBulkSearch({ requestType });

    return {
        handleReject, handleBulkReject, handleBulkMarkDuplicate, handleDelete, handleBulkDelete,
        rejectingRequest, setRejectingRequest, rejectionReason, setRejectionReason, isRejecting,
        setIsRejecting, deletingRequest, setDeletingRequest, isDeletingRequest, setIsDeletingRequest,
        selectedIds, setSelectedIds, headerCheckedState, onToggleSelectAll, onToggleSelect,
        bulkRejectOpen, setBulkRejectOpen, bulkRejectionReason, setBulkRejectionReason, isBulkRejecting,
        setIsBulkRejecting, bulkDeleteOpen, setBulkDeleteOpen, isBulkDeleting, setIsBulkDeleting,
        bulkDuplicateOpen, setBulkDuplicateOpen, isBulkDuplicating, setIsBulkDuplicating, requestType,
        searchQuery, setSearchQuery, searchResults, searching, selectedTargetId, setSelectedTargetId,
        resetSearch,
    };
}
