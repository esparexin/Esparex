"use client";
import React, { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ColumnDef } from "./DataTableTypes";

;

interface PaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    pageSize: number;
    onPageChange: (page: number) => void;
}

export interface DataTableProps<T> {
    data: T[];
    columns: ColumnDef<T>[];
    isLoading?: boolean;
    emptyMessage?: string;
    onRowClick?: (item: T) => void;
    pagination?: PaginationProps;
    viewportClassName?: string;
    toolbar?: React.ReactNode;
    selectedCount?: number;
    bulkActions?: React.ReactNode;
    enableColumnVisibility?: boolean;
    enableCsvExport?: boolean;
    csvFileName?: string;
    onExportCsv?: () => void;
    sortState?: { columnId: string; direction: "asc" | "desc" } | null;
    onSortChange?: (columnId: string) => void;
    columnVisibility?: Record<string, boolean>;
    onColumnVisibilityChange?: (visibility: Record<string, boolean>) => void;
    hideColumnVisibilityButton?: boolean;
    virtualOverscan?: number;
    virtualEstimateSize?: number;
    loadingRowCount?: number;
    emptyState?: React.ReactNode;
}

export function useDataTableRows<T extends { id: string | number }>({
    data,
    columns,
    isLoading,
    emptyMessage = "No data found",
    onRowClick,
    pagination,
    viewportClassName,
    toolbar,
    selectedCount = 0,
    bulkActions,
    enableColumnVisibility = false,
    enableCsvExport = false,
    csvFileName = "export.csv",
    onExportCsv,
    sortState,
    onSortChange,
    columnVisibility: controlledColumnVisibility,
    onColumnVisibilityChange,
    hideColumnVisibilityButton = false,
    virtualOverscan = 5,
    virtualEstimateSize = 40,
    loadingRowCount = 5,
    emptyState,

}: DataTableProps<T>) {

    const loadingRows = Array.from({ length: loadingRowCount }, (_, i) => i);

    const { currentPage = 1, totalPages = 1, totalItems = data.length, pageSize = 20, onPageChange } = pagination || {};
    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);

    const parentRef = useRef<HTMLDivElement>(null);
    const [internalColumnVisibility, setInternalColumnVisibility] = React.useState<Record<string, boolean>>(() =>
        Object.fromEntries(
            columns.map((column, index) => [
                column.id || String(column.accessorKey || index),
                column.defaultVisible !== false,
            ])
        )
    );

    const columnVisibility = controlledColumnVisibility ?? internalColumnVisibility;
    const setColumnVisibility = (updater: Record<string, boolean> | ((prev: Record<string, boolean>) => Record<string, boolean>)) => {
        if (onColumnVisibilityChange) {
            const nextValue = typeof updater === "function" ? updater(columnVisibility) : updater;
            onColumnVisibilityChange(nextValue);
        } else {
            setInternalColumnVisibility(updater);
        }
    };

    const getScrollElement = React.useCallback(() => parentRef.current, []);
    const estimateSize = React.useCallback(() => virtualEstimateSize, [virtualEstimateSize]);

    const rowVirtualizer = useVirtualizer({
        count: data.length,
        getScrollElement,
        estimateSize,
        overscan: virtualOverscan,
    });

    const virtualItems = rowVirtualizer.getVirtualItems();
    const firstVirtualItem = virtualItems[0];
    const lastVirtualItem = virtualItems.length > 0 ? virtualItems[virtualItems.length - 1] : undefined;
    const visibleColumns = columns.filter((column, index) => {
        const key = column.id || String(column.accessorKey || index);
        return columnVisibility[key] !== false;
    });

    const exportCsv = () => {
        if (onExportCsv) {
            onExportCsv();
            return;
        }

        const headers = visibleColumns.map((column) => column.header);
        const rows = data.map((item) =>
            visibleColumns.map((column) => {
                const value = column.exportValue
                    ? column.exportValue(item)
                    : column.accessorKey
                        ? item[column.accessorKey]
                        : "";
                const normalized = value == null ? "" : String(value).replace(/"/g, '""');
                return `"${normalized}"`;
            })
        );

        const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = csvFileName;
        link.click();
        URL.revokeObjectURL(url);
    };

    return {
        data, columns, isLoading, emptyMessage, onRowClick, viewportClassName, toolbar, selectedCount,
        bulkActions, enableColumnVisibility, enableCsvExport, sortState, onSortChange,
        hideColumnVisibilityButton, emptyState, loadingRows, currentPage, totalPages, totalItems,
        onPageChange, startItem, endItem, parentRef, columnVisibility, setColumnVisibility,
        rowVirtualizer, virtualItems, firstVirtualItem, lastVirtualItem, visibleColumns, exportCsv,
    };
}
