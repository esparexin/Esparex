import React from "react";
import { MoreHorizontal } from "lucide-react";
import { DataTableRow } from "./DataTableRow";
import type { VirtualItem, Virtualizer } from "@tanstack/react-virtual";
import type { ColumnDef } from "./DataTableTypes";

export interface DataTableBodyProps<T extends { id: string | number }> {
    data: T[];
    virtualItems: VirtualItem[];
    firstVirtualItem: VirtualItem | undefined;
    lastVirtualItem: VirtualItem | undefined;
    visibleColumns: ColumnDef<T>[];
    rowVirtualizer: Virtualizer<HTMLDivElement, Element>;
    emptyMessage: string;
    emptyState?: React.ReactNode;
    onRowClick?: (item: T) => void;
}

export function DataTableBody<T extends { id: string | number }>({
    data, virtualItems, firstVirtualItem, lastVirtualItem, visibleColumns, rowVirtualizer, emptyMessage, emptyState, onRowClick
}: DataTableBodyProps<T>) {
    const spacerRow = (height: number) => {
        if (height <= 0) return null;
        const measuredSpace: React.CSSProperties = { height };
        return (
            <tr aria-hidden="true">
                <td colSpan={visibleColumns.length} style={measuredSpace} />
            </tr>
        );
    };
    return (
        <tbody className="divide-y divide-border bg-card">
            {data.length > 0 ? (
                <>
                    {firstVirtualItem && spacerRow(firstVirtualItem.start)}
                    {virtualItems.map((virtualRow) => {
                        const item = data[virtualRow.index];
                        if (!item) return null;
                        return (
                            <DataTableRow
                                key={virtualRow.key ?? virtualRow.index}
                                item={item}
                                virtualRow={virtualRow}
                                visibleColumns={visibleColumns}
                                measureElement={rowVirtualizer.measureElement}
                                onRowClick={onRowClick}
                            />
                        );
                    })}
                    {lastVirtualItem && spacerRow(rowVirtualizer.getTotalSize() - lastVirtualItem.end)}
                </>
            ) : (
                <tr>
                    <td colSpan={visibleColumns.length} className="px-6 py-12 text-center text-muted-foreground font-medium bg-muted/10">
                        {emptyState || (
                            <div className="flex flex-col items-center gap-2">
                                <MoreHorizontal size={32} className="text-muted-foreground/40" />
                                {emptyMessage}
                            </div>
                        )}
                    </td>
                </tr>
            )}
        </tbody>
    );
}
