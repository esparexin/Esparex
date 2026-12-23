"use client";
import { ArrowUpDown } from "lucide-react";
import { DataTableToolbar } from "./DataTableToolbar";
import { DataTableBody } from "./DataTableBody";
import { DataTablePagination } from "./DataTablePagination";
import { type DataTableProps, useDataTableRows } from './useDataTableRows';

export function DataTable<T extends { id: string | number }>(props: DataTableProps<T>) {
    const dataTableRowsState = useDataTableRows<T>(props);
    const {
        data, columns, isLoading, emptyMessage, onRowClick, viewportClassName, toolbar, selectedCount,
        bulkActions, enableColumnVisibility, enableCsvExport, sortState, onSortChange,
        hideColumnVisibilityButton, emptyState, loadingRows, currentPage, totalPages, totalItems,
        onPageChange, startItem, endItem, parentRef, columnVisibility, setColumnVisibility,
        rowVirtualizer, virtualItems, firstVirtualItem, lastVirtualItem, visibleColumns, exportCsv,
    } = dataTableRowsState;

    return (
        <div className="w-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            {isLoading ? (
                <div className="w-full bg-card border border-border rounded-xl overflow-hidden animate-pulse">
                    <div className="h-12 bg-muted border-b border-border" />
                    {loadingRows.map((i) => (
                        <div key={i} className="h-16 border-b border-border/50 mx-4" />
                    ))}
                </div>
            ) : (
                <>
                    <DataTableToolbar
                        toolbar={toolbar}
                        bulkActions={bulkActions}
                        selectedCount={selectedCount}
                        enableColumnVisibility={enableColumnVisibility}
                        hideColumnVisibilityButton={hideColumnVisibilityButton}
                        columns={columns}
                        columnVisibility={columnVisibility}
                        setColumnVisibility={setColumnVisibility}
                        enableCsvExport={enableCsvExport}
                        exportCsv={exportCsv}
                    />
                    <div
                        ref={parentRef}
                        className={`custom-scrollbar overflow-auto max-h-[70vh] ${viewportClassName || ""}`}
                    >
                            <table className="w-full text-left text-body tabular-nums border-collapse min-w-[600px]">
                            <thead className="bg-muted text-muted-foreground border-b border-border sticky top-0 z-10">
                                <tr>
                                    {visibleColumns.map((col, idx) => {
                                        const isSortable = Boolean(col.sortable && onSortChange);
                                        const columnId = col.id || String(col.accessorKey || idx);
                                        const isSorted = Boolean(sortState && columnId === sortState.columnId);

                                        return (
                                            <th key={idx} className={`px-3.5 py-2.5 sm:px-4 sm:py-2.5 font-semibold uppercase tracking-wider text-tiny ${col.className || ""}`}>
                                                {isSortable ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => onSortChange!(columnId)}
                                                        className="flex items-center gap-2 group transition-colors cursor-pointer hover:text-foreground"
                                                        aria-label={typeof col.header === "string" ? `Sort by ${col.header}` : undefined}
                                                    >
                                                        {col.header}
                                                        <ArrowUpDown
                                                            size={12}
                                                            className={`transition-opacity ${
                                                                isSorted
                                                                    ? "opacity-100 text-foreground"
                                                                    : "opacity-0 group-hover:opacity-100"
                                                            }`}
                                                        />
                                                    </button>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        {col.header}
                                                    </div>
                                                )}
                                            </th>
                                        );
                                    })}
                                </tr>
                            </thead>
                            <DataTableBody
                                data={data}
                                virtualItems={virtualItems}
                                firstVirtualItem={firstVirtualItem}
                                lastVirtualItem={lastVirtualItem}
                                visibleColumns={visibleColumns}
                                rowVirtualizer={rowVirtualizer}
                                emptyMessage={emptyMessage}
                                emptyState={emptyState}
                                onRowClick={onRowClick}
                            />
                        </table>
                    </div>

                    <DataTablePagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        totalItems={totalItems}
                        startItem={startItem}
                        endItem={endItem}
                        dataLength={data.length}
                        onPageChange={onPageChange}
                    />
                </>
            )}
        </div>
    );
}
