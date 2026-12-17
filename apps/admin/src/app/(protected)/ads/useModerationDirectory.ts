"use client";
import { useEffect, useMemo, useState } from "react";
import { getListingPresentation } from "@/components/moderation/listingPresentation";
import { useAdFilters } from "./hooks/useAdFilters";
import { useAdSelection } from "./hooks/useAdSelection";
import { useAdTableData } from "./hooks/useAdTableData";
import { useAdActions } from "./hooks/useAdActions";

const allowed = new Set(["pending", "live", "rejected", "deactivated", "sold", "expired", "all"]);

export type AdsViewProps = {
    mode?: "ads";
    listingType?: "ad" | "service" | "spare_part";
};

export function useModerationDirectory({ listingType }: AdsViewProps) {

    const presentation = getListingPresentation(listingType);
    const entityLabel = presentation.actionEntityLabel;
    const entityLabelPlural = presentation.actionEntityLabelPlural;

    const [refreshKey, setRefreshKey] = useState(0);
    const refresh = () => setRefreshKey((value) => value + 1);

    // ── Local UI State ─────────────────────────────────────────────────────────
    const [columnVisibility, setColumnVisibility] = useState<Record<string, boolean>>({
        select: true,
        image: true,
        details: true,
        seller: true,
        location: true,
        attribute: true,
        risk: true,
        status: true,
        created: true,
        actions: true
    });

    // ── Modular Hooks ──────────────────────────────────────────────────────────
    const {
        filters, page, pageSize, updateFilter, clearFilters, replaceRoute
    } = useAdFilters(listingType);
    const normalizedStatus = allowed.has(filters.status) ? filters.status : "all";

    const {
        items, pagination, isLoading, error, moduleTabs, activeStatusOptions
    } = useAdTableData({ filters, page, pageSize, refreshKey });

    const {
        selectedIds, selectedCount, toggleSelect, toggleSelectAll, setSelectedIds
    } = useAdSelection(items);

    const {
        viewAd, viewModalOpen, setViewModalOpen, viewLoading, viewError, handleView, setViewAd, setViewError,
        rejectModalOpen, setRejectModalOpen, rejectTitle, rejectTargetIds, isMutating, setRejectTargetIds, setRejectTitle,
        openSingleReject, openBulkReject, handleRejectSubmit,
        handleApprove, handleDeactivate, handleActivate, handleDelete, handleBanSeller,
        handleBulkApprove, handleBulkDelete, handleBulkDeactivate, handleBulkExpire, handleBulkExtend,
        handleBulkResendWarnings, handleBulkResendSpotlightWarnings,
        handleModalApprove, handleModalDeactivate, handleModalActivate, handleModalBlockSeller, handleModalExtend,
        deleteModalOpen, setDeleteModalOpen, deleteTargetIds, deleteDisplayTitle, handleConfirmDelete,
        banModalOpen, setBanModalOpen, banTargetSellerName, handleConfirmBan,
    } = useAdActions({
        items,
        entityLabel,
        entityLabelPlural,
        refresh,
        selectedIds,
        setSelectedIds
    });

    // ── Sync: Page existence check ───────────────────────────────────────────
    useEffect(() => {
        if (page > pagination.pages && pagination.pages > 0) {
            replaceRoute({ page: pagination.pages });
        }
    }, [page, pagination.pages, replaceRoute]);

    const columnOptions = useMemo(() => [
        { id: "select", label: "Checkboxes" },
        { id: "image", label: "Image" },
        { id: "details", label: "Details" },
        { id: "seller", label: "Seller" },
        { id: "location", label: "Location" },
        { id: "attribute", label: presentation.attributeHeader },
        { id: "risk", label: "Risk" },
        { id: "status", label: "Status" },
        { id: "created", label: "Created" },
        { id: "actions", label: "Actions" },
    ], [presentation.attributeHeader]);

    return {
        listingType, presentation, entityLabel, entityLabelPlural, refresh, columnVisibility,
        setColumnVisibility, filters, page, updateFilter, clearFilters, replaceRoute, normalizedStatus,
        items, pagination, isLoading, error, moduleTabs, activeStatusOptions, selectedIds,
        selectedCount, toggleSelect, toggleSelectAll, viewAd, viewModalOpen, setViewModalOpen,
        viewLoading, viewError, handleView, setViewAd, setViewError, rejectModalOpen,
        setRejectModalOpen, rejectTitle, rejectTargetIds, isMutating, setRejectTargetIds,
        setRejectTitle, openSingleReject, openBulkReject, handleRejectSubmit, handleApprove,
        handleDeactivate, handleActivate, handleDelete, handleBanSeller, handleBulkApprove,
        handleBulkDelete, handleBulkDeactivate, handleBulkExpire, handleBulkExtend,
        handleBulkResendWarnings, handleBulkResendSpotlightWarnings, handleModalApprove,
        handleModalDeactivate, handleModalActivate, handleModalBlockSeller, handleModalExtend,
        deleteModalOpen, setDeleteModalOpen, deleteTargetIds, deleteDisplayTitle, handleConfirmDelete,
        banModalOpen, setBanModalOpen, banTargetSellerName, handleConfirmBan, columnOptions,
    };
}
