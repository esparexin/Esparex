"use client";
import * as React from "react";
import { ViewToggle } from "./ViewToggle";
import { type SortOption } from "@/lib/publicBrowseSort";
import { SortDropdown } from './SortDropdown';

export type { SortOption } from "@/lib/publicBrowseSort";

type SearchResultsHeaderProps = {
    total: number;
    sort: SortOption;
    view?: "grid" | "list";
    onSortChange: (v: SortOption) => void;
    onViewChange?: (v: "grid" | "list") => void;
    filterNode?: React.ReactNode;
    activeFilterCount?: number;
    categoryName?: string | null;
};

export function SearchResultsHeader({
    total,
    sort,
    view,
    onSortChange,
    onViewChange,
    filterNode,
    categoryName,
}: SearchResultsHeaderProps) {
    const [sortOpen, setSortOpen] = React.useState(false);

    return (
        <div className="py-0.5 mb-1.5 border-none bg-transparent shadow-none">
            <div className="flex items-center justify-between gap-3">
                {/* Left side: Filter Trigger (Mobile only) & Result Count / Category Title */}
                <div className="flex items-center gap-2.5 md:gap-3 min-w-0 flex-1">
                    {filterNode && <div className="shrink-0 lg:hidden">{filterNode}</div>}
                    {categoryName ? (
                        <h2 className="text-body-lg sm:text-h4 font-bold text-foreground tracking-tight leading-none truncate">
                            {categoryName}
                        </h2>
                    ) : typeof total === "number" && total > 0 ? (
                        <p className="text-small font-medium text-foreground-secondary tracking-tight">
                            Showing <span className="font-bold text-foreground tabular-nums">{total}</span> {total === 1 ? "ad" : "ads"}
                        </p>
                    ) : null}
                </div>

                {/* Right side: View toggle & SortDropdown instance */}
                <div className="flex items-center gap-2 md:gap-3 shrink-0">
                    {onViewChange && <ViewToggle view={view ?? "grid"} onViewChange={onViewChange} />}
                    <SortDropdown
                        open={sortOpen}
                        onOpenChange={setSortOpen}
                        sort={sort}
                        onSelect={onSortChange}
                    />
                </div>
            </div>
        </div>
    );
}
