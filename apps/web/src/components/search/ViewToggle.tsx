"use client";

import { LayoutGrid, List, Button } from "@esparex/ui";

import type { BrowseViewMode } from "../user/browseViewPreference";

interface ViewToggleProps {
    view: BrowseViewMode;
    onViewChange: (v: BrowseViewMode) => void;
}

export function ViewToggle({ view, onViewChange }: ViewToggleProps) {
    const next = view === "grid" ? "list" : "grid";
    const Icon = next === "list" ? List : LayoutGrid;
    return (
        <Button type="button" size="icon" variant="outline" className="h-11 w-11 shrink-0 rounded-full"
            aria-label={next === "list" ? "Switch to list view" : "Switch to grid view"}
            onClick={() => onViewChange(next)}>
            <Icon className="size-4" aria-hidden="true" />
        </Button>
    );
}
