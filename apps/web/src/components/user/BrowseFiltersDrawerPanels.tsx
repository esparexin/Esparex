"use client";
import { Check } from "@esparex/ui";
import { Label, Checkbox } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { LISTING_TYPE_TABS } from "./ListingTypeTabs";
import { CONDITION_OPTIONS } from "./BrowseFilterSidebar";
import { renderBrowseDrawerFilters } from './RenderBrowseDrawerFilters';
import { type BrowseFiltersDrawerPanelsProps } from './browseFiltersDrawerPanelsTypes';

export { type FilterTab, type BrowseFiltersDrawerPanelsProps } from './browseFiltersDrawerPanelsTypes';
export function BrowseFiltersDrawerPanels(props: BrowseFiltersDrawerPanelsProps) {
    const { activeTab, browseType, onTypeChange, onClose, categories, selectedCategory, onCategoryChange, getCategoryValue, deviceCondition, onDeviceConditionChange } = props;

  return (
    <div className="flex-1 p-4 overflow-y-auto bg-card">
      {activeTab === "type" && onTypeChange && (
        <div className="space-y-1.5">
          {LISTING_TYPE_TABS.map((tab) => {
            const isSelected = (browseType ?? "all") === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onTypeChange(tab.id);
                  onClose();
                }}
                className={cn(
                  "flex w-full items-center justify-between px-3 py-2.5 rounded-lg text-caption font-medium transition-colors border min-h-[40px]",
                  isSelected
                    ? "bg-primary text-primary-foreground border-primary font-semibold shadow-sm"
                    : "border-border/80 bg-background text-foreground-secondary hover:bg-muted"
                )}
              >
                <span>{tab.label}</span>
                {isSelected && <Check className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {activeTab === "category" && (
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onCategoryChange("all")}
            className={cn(
              "flex w-full items-center justify-between px-3 py-2 rounded-lg text-caption font-medium transition-colors min-h-[36px]",
              !selectedCategory || selectedCategory === "all"
                ? "bg-primary text-primary-foreground font-semibold"
                : "text-foreground-secondary hover:bg-muted"
            )}
          >
            <span>All Categories</span>
            {(!selectedCategory || selectedCategory === "all") && (
              <Check className="size-4 shrink-0" />
            )}
          </button>

          {categories.map((cat) => {
            const val = getCategoryValue(cat);
            const isSelected = selectedCategory === val || selectedCategory === cat.slug || selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryChange(val)}
                className={cn(
                  "flex w-full items-center justify-between px-3 py-2 rounded-lg text-caption font-medium transition-colors min-h-[36px]",
                  isSelected
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "text-foreground-secondary hover:bg-muted"
                )}
              >
                <span className="truncate">{cat.name}</span>
                {isSelected && <Check className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {activeTab === "budget" && (
        renderBrowseDrawerFilters(props)
      )}

      {activeTab === "condition" && (
        <div className="space-y-3">
          <Label className="text-caption font-bold text-foreground-subtle uppercase tracking-wider">
            Device Condition
          </Label>
          <div className="space-y-2">
            {CONDITION_OPTIONS.map((item) => {
              const isChecked = deviceCondition === item.id;
              return (
                <div key={item.id} className="flex items-center gap-3 px-3 py-2 rounded-lg border border-border hover:bg-muted min-h-[38px]">
                  <Checkbox
                    id={`drawer-cond-${item.id}`}
                    checked={isChecked}
                    onCheckedChange={(checked) => {
                      onDeviceConditionChange?.(checked ? item.id : "");
                    }}
                  />
                  <Label
                    htmlFor={`drawer-cond-${item.id}`}
                    className="text-caption font-medium text-foreground-secondary cursor-pointer flex-1"
                  >
                    {item.label}
                  </Label>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
