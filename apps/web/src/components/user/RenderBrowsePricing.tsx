"use client";
import { ChevronDown, ChevronRight } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useFilterSidebar } from './useFilterSidebar';

export function renderBrowsePricing(filterSidebarState: NonNullable<ReturnType<typeof useFilterSidebar>>) {
    const { categories, selectedCategory, onCategoryChange, categoryExpanded, setCategoryExpanded } = filterSidebarState;
    return (
        <div className="space-y-2.5 border-b border-border/60 pb-4">
          <button
            type="button"
            aria-expanded={categoryExpanded}
            aria-controls="filter-categories-section"
            onClick={() => setCategoryExpanded(!categoryExpanded)}
            className="flex w-full items-center justify-between text-caption font-bold uppercase tracking-wider text-foreground hover:text-primary transition-colors cursor-pointer"
          >
            <span>Categories</span>
            <ChevronDown className={cn("size-4 transition-transform text-foreground-subtle", !categoryExpanded && "-rotate-90")} />
          </button>

          {categoryExpanded && (
            <nav id="filter-categories-section" aria-label="Category Tree Navigation" className="pt-1 space-y-1">
              <button
                type="button"
                onClick={() => onCategoryChange("all")}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3 py-2 text-small font-medium transition-all cursor-pointer",
                  !selectedCategory || selectedCategory === "all"
                    ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                    : "text-foreground hover:bg-muted/80 hover:text-primary"
                )}
              >
                <span>All Categories</span>
              </button>
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat.slug || selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onCategoryChange(cat.slug || cat.id)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-3 py-2 text-small font-medium transition-all cursor-pointer",
                      isSelected
                        ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                        : "text-foreground hover:bg-muted/80 hover:text-primary"
                    )}
                  >
                    <span className="truncate">{cat.name}</span>
                    {isSelected && <ChevronRight className="size-[theme(spacing[3.5])] shrink-0" />}
                  </button>
                );
              })}
            </nav>
          )}
        </div>
    );
}
