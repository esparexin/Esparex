"use client";
import { SlidersHorizontal, ChevronDown, RotateCcw } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { Checkbox } from "@esparex/ui";
import { Label } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { LISTING_TYPE_TABS } from "./ListingTypeTabs";
import { type BrowseFilterSidebarProps, useFilterSidebar, CONDITION_OPTIONS } from './useFilterSidebar';
import { renderBrowsePricing } from './RenderBrowsePricing';
import { renderBrowseCondition } from './RenderBrowseCondition';

export { type BrowseFilterSidebarProps, CONDITION_OPTIONS } from './useFilterSidebar';
export function BrowseFilterSidebar(props: BrowseFilterSidebarProps) {
    const filterSidebarState = useFilterSidebar(props);
    const {
        browseType, onTypeChange, deviceCondition, onDeviceConditionChange, onReset, activeFilterCount,
        className, conditionExpanded, setConditionExpanded,
    } = filterSidebarState;

  return (
    <div
      role="region"
      aria-label="Filter listings"
      className={cn("w-[260px] rounded-2xl border border-border bg-card p-5 shadow-sm space-y-5", className)}
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
        <div className="flex min-h-7 items-center gap-2">
          <SlidersHorizontal className="size-4 text-foreground-secondary" />
          <h2 className="text-body-lg font-bold text-foreground tracking-tight">Filters</h2>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-caption font-bold text-primary-foreground">
              {activeFilterCount}
            </span>
          )}
        </div>
        {activeFilterCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onReset} className="h-7 text-caption font-semibold text-foreground-secondary hover:text-destructive px-2 gap-1">
            <RotateCcw className="size-3" />
            Clear
          </Button>
        )}
      </div>

      {/* 0. Listing Type Section */}
      {onTypeChange && (
        <div className="space-y-2.5 border-b border-border/60 pb-4">
          <span className="text-caption font-bold uppercase tracking-wider text-foreground-secondary">
            Listing Type
          </span>
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            {LISTING_TYPE_TABS.map((tab) => {
              const isSelected = (browseType ?? "all") === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTypeChange(tab.id)}
                  className={cn(
                    "flex items-center justify-center rounded-xl px-2.5 py-1.5 text-caption font-medium transition-all border text-center cursor-pointer",
                    isSelected
                      ? "bg-primary text-primary-foreground border-primary shadow-sm font-semibold"
                      : "border-border/80 bg-background text-foreground hover:bg-muted/80 hover:text-primary"
                  )}
                >
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 1. Category Tree Section */}
      {renderBrowsePricing(filterSidebarState)}

      {/* 2. Price Range Section */}
      {renderBrowseCondition(filterSidebarState)}

      {/* 3. Condition Section */}
      <div className="space-y-3">
        <button
          type="button"
          aria-expanded={conditionExpanded}
          aria-controls="filter-condition-section"
          onClick={() => setConditionExpanded(!conditionExpanded)}
          className="flex w-full items-center justify-between text-caption font-bold uppercase tracking-wider text-foreground hover:text-primary transition-colors cursor-pointer"
        >
          <span>Condition</span>
          <ChevronDown className={cn("size-4 transition-transform text-foreground-subtle", !conditionExpanded && "-rotate-90")} />
        </button>

        {conditionExpanded && (
          <div id="filter-condition-section" className="space-y-2 pt-1">
            {CONDITION_OPTIONS.map((cond) => {
              const isChecked = deviceCondition === cond.id;
              return (
                <div key={cond.id} className="flex items-center gap-2.5 min-h-[36px] px-1 py-0.5 rounded-lg hover:bg-muted/40 transition-colors">
                  <Checkbox
                    id={`sidebar-cond-${cond.id}`}
                    checked={isChecked}
                    onCheckedChange={(checked) => {
                      onDeviceConditionChange?.(checked ? cond.id : "");
                    }}
                  />
                  <Label htmlFor={`sidebar-cond-${cond.id}`} className="text-small font-medium text-foreground cursor-pointer hover:text-primary">
                    {cond.label}
                  </Label>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
