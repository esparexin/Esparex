"use client";
import * as React from "react";
import { ViewToggle } from "./ViewToggle";
import { type SortOption } from "@/lib/publicBrowseSort";
import { SortDropdown } from './SortDropdown';

export type { SortOption } from "@/lib/publicBrowseSort";

type SearchResultsHeaderProps = {
    sort: SortOption;
    view?: "grid" | "list";
    onSortChange: (v: SortOption) => void;
    onViewChange?: (v: "grid" | "list") => void;
    filterNode?: React.ReactNode;
};

export function SearchResultsHeader({
    sort,
    view,
    onSortChange,
    onViewChange,
    filterNode,
}: SearchResultsHeaderProps) {
    const [sortOpen, setSortOpen] = React.useState(false);

    return (
        <div className="flex items-center justify-between gap-1">
            {filterNode && <div className="shrink-0 lg:hidden">{filterNode}</div>}
            <div className="ml-auto flex min-w-0 items-center gap-2">
                <SortDropdown open={sortOpen} onOpenChange={setSortOpen} sort={sort} onSelect={onSortChange} />
                {onViewChange && <ViewToggle view={view ?? "grid"} onViewChange={onViewChange} />}
            </div>
        </div>
    );
}
