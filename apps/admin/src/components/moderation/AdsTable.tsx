"use client";
import { DataTable } from "@esparex/ui";
import { type AdsTableProps, useAdTableActions } from './UseAdTableActions';
import { useModerationColumns } from './UseModerationColumns';

export function AdsTable(props: AdsTableProps) {
    const adTableActionsState = useAdTableActions(props);
    const moderationColumnsState = useModerationColumns(adTableActionsState);
    const {
        data, isLoading, emptyMessage, currentPage, totalPages, totalItems, pageSize, onPageChange,
        bulkActions, columnVisibility, onColumnVisibilityChange, hideColumnVisibilityButton,
        selectedSet,
    } = adTableActionsState;
    const { columns } = moderationColumnsState;

    return (
        <DataTable
            data={data}
            columns={columns}
            isLoading={isLoading}
            emptyMessage={emptyMessage || "No listings found"}
            selectedCount={selectedSet.size}
            bulkActions={bulkActions}
            enableColumnVisibility
            hideColumnVisibilityButton={hideColumnVisibilityButton}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={onColumnVisibilityChange}
            pagination={{
                currentPage,
                totalPages,
                totalItems,
                pageSize,
                onPageChange
            }}
        />
    );
}
