"use client";
import * as React from "react";
import { Button, X } from "@esparex/ui";
import type { ActiveFilter } from "../user/useBrowseFilterPipeline";
import { ViewToggle } from "./ViewToggle";
import { type SortOption } from "@/lib/publicBrowseSort";
import { SortDropdown } from './SortDropdown';

export type { SortOption } from "@/lib/publicBrowseSort";

type SearchResultsHeaderProps = {
    sort: SortOption;
    view?: "grid" | "list";
    onSortChange: (v: SortOption) => void;
    onViewChange?: (v: "grid" | "list") => void;
    activeFilterBadges: ActiveFilter[];
    onRemoveFilter: (changes: ActiveFilter["clear"]) => void;
    filterNode?: React.ReactNode;
};

export function SearchResultsHeader({
    sort,
    view,
    onSortChange,
    onViewChange,
    activeFilterBadges,
    onRemoveFilter,
    filterNode,
}: SearchResultsHeaderProps) {
    const [sortOpen, setSortOpen] = React.useState(false);

    const controls = React.useRef<HTMLDivElement>(null);

    function removeFilter(button: HTMLButtonElement, filter: ActiveFilter) {
        const sibling = button.previousElementSibling ?? button.nextElementSibling;
        const target = sibling instanceof HTMLButtonElement ? sibling : controls.current?.querySelector("button");
        target?.focus();
        onRemoveFilter(filter.clear);
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-x-1 lg:flex-nowrap">
            {filterNode && <div className="shrink-0 lg:hidden">{filterNode}</div>}
            {activeFilterBadges.length > 0 && (
              <div role="group" aria-label="Applied filters" className="order-last flex min-w-0 w-full flex-wrap gap-x-1.5 lg:order-none lg:w-auto">
                {activeFilterBadges.map(filter => (
                  <Button
                    key={filter.key}
                    type="button"
                    variant="ghost"
                    aria-label={`Remove ${filter.label} filter`}
                    onClick={event => removeFilter(event.currentTarget, filter)}
                    className="min-h-11 h-auto max-w-full rounded-full px-0 py-1 text-caption font-medium hover:bg-transparent"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 rounded-full bg-primary/10 px-3 py-2 text-foreground hover:bg-primary/20">
                      <span className="min-w-0 whitespace-normal break-words">{filter.label}</span>
                      <X aria-hidden="true" className="size-4 shrink-0" />
                    </span>
                  </Button>
                ))}
              </div>
            )}
            <div ref={controls} className="ml-auto flex min-w-0 lg:shrink-0 items-center gap-2">
                <SortDropdown open={sortOpen} onOpenChange={setSortOpen} sort={sort} onSelect={onSortChange} />
                {onViewChange && <ViewToggle view={view ?? "grid"} onViewChange={onViewChange} />}
            </div>
        </div>
    );
}
