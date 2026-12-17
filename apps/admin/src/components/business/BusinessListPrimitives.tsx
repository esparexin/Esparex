"use client";
import type { ReactNode } from "react";
import { DataTable, type ColumnDef } from "@esparex/ui";
import { Business } from "@esparex/contracts";
import { AdminFilterToolbar } from "@/components/layout/AdminFilterToolbar";

export { createBusinessStatusColumn } from './BusinessStatus';
export { BusinessActionButton, createBusinessActionsColumn } from './BusinessActions';
export function BusinessSearchToolbar({
    search,
    onSearchChange,
    placeholder,
    summary,
    extraFilters,
}: {
    search: string;
    onSearchChange: (value: string) => void;
    placeholder: string;
    summary: ReactNode;
    extraFilters?: ReactNode;
    wrap?: boolean;
    searchClassName?: string;
}) {
    return (
        <AdminFilterToolbar
            search={search}
            onSearchChange={onSearchChange}
            searchPlaceholder={placeholder}
            extraFilters={
                <>
                    {extraFilters}
                    {summary ? <div className="ml-auto text-caption text-foreground-subtle font-medium">{summary}</div> : null}
                </>
            }
        />
    );
}

export function BusinessTypesCell({
    businessTypes,
    max = 2,
}: {
    businessTypes?: string[];
    max?: number;
}) {
    return (
        <div className="text-caption text-foreground-secondary truncate max-w-[120px]">
            {(businessTypes ?? []).slice(0, max).join(", ") || "—"}
        </div>
    );
}

export function BusinessListTable({
    data,
    columns,
    isLoading,
    page,
    setPage,
    pagination,
    onRowClick,
    emptyMessage,
    selectedCount,
    bulkActions,
}: {
    data: Business[];
    columns: ColumnDef<Business>[];
    isLoading: boolean;
    page: number;
    setPage: (nextPage: number) => void;
    pagination: {
        pages: number;
        total: number;
    };
    onRowClick: (business: Business) => void;
    emptyMessage: string;
    selectedCount?: number;
    bulkActions?: ReactNode;
}) {
    return (
        <DataTable
            data={data}
            columns={columns}
            isLoading={isLoading}
            onRowClick={onRowClick}
            pagination={{
                currentPage: page,
                totalPages: pagination.pages,
                totalItems: pagination.total,
                pageSize: 20,
                onPageChange: setPage,
            }}
            emptyMessage={emptyMessage}
            selectedCount={selectedCount}
            bulkActions={bulkActions}
        />
    );
}
