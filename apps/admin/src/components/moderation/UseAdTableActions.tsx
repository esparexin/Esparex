"use client";
import { useCallback, useMemo } from "react";
import { AdminModerationActions } from "./AdminModerationActions";
import type { ModerationItem } from "./moderationTypes";
import { getListingPresentation } from "./listingPresentation";
import { ListingTypeValue } from "@esparex/contracts";

export type AdsTableProps = {
    data: ModerationItem[];
    listingType?: ListingTypeValue;
    isLoading?: boolean;
    emptyMessage?: string;
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    selectedIds: string[];
    onToggleSelect: (adId: string, checked: boolean) => void;
    onToggleSelectAll: (checked: boolean) => void;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    onView: (ad: ModerationItem) => void;
    onApprove: (ad: ModerationItem) => void;
    onReject: (ad: ModerationItem) => void;
    onDeactivate: (ad: ModerationItem) => void;
    onActivate: (ad: ModerationItem) => void;
    onDelete: (ad: ModerationItem) => void;
    onBanSeller: (ad: ModerationItem) => void;
    bulkActions?: React.ReactNode;
    showCheckboxes?: boolean;
    columnVisibility?: Record<string, boolean>;
    onColumnVisibilityChange?: (visibility: Record<string, boolean>) => void;
    hideColumnVisibilityButton?: boolean;
};

export function useAdTableActions({
    data,
    listingType,
    isLoading,
    emptyMessage,
    currentPage,
    totalPages,
    totalItems,
    pageSize,
    selectedIds,
    onToggleSelect,
    onToggleSelectAll,
    onPageChange,
    onPageSizeChange: _onPageSizeChange,
    onView,
    onApprove,
    onReject,
    onDeactivate,
    onActivate,
    onDelete,
    onBanSeller,
    bulkActions,
    showCheckboxes = true,
    columnVisibility,
    onColumnVisibilityChange,
    hideColumnVisibilityButton
}: AdsTableProps) {

    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
    const allSelected = data.length > 0 && data.every((item) => selectedSet.has(item.id));
    const headerCheckedState: boolean | "indeterminate" = allSelected
        ? true
        : selectedSet.size > 0
        ? "indeterminate"
        : false;
    const presentation = useMemo(() => getListingPresentation(listingType), [listingType]);

    const renderAction = useCallback((item: ModerationItem) => (
        <AdminModerationActions
            status={item.status}
            onView={() => onView(item)}
            onApprove={() => onApprove(item)}
            onReject={() => onReject(item)}
            onDeactivate={() => onDeactivate(item)}
            onActivate={() => onActivate(item)}
            onDelete={() => onDelete(item)}
            onBlockSeller={item.sellerId ? () => onBanSeller(item) : undefined}
        />
    ), [onActivate, onApprove, onBanSeller, onDeactivate, onDelete, onReject, onView]);

    return {
        data, listingType, isLoading, emptyMessage, currentPage, totalPages, totalItems, pageSize,
        onToggleSelect, onToggleSelectAll, onPageChange, bulkActions, showCheckboxes, columnVisibility,
        onColumnVisibilityChange, hideColumnVisibilityButton, selectedSet, headerCheckedState,
        presentation, renderAction,
    };
}
