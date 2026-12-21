"use client";
import { focusSheetTrigger } from "@/hooks/useVisualViewport";
import { memo, useState } from "react";
import { SlidersHorizontal } from "@esparex/ui";
import type { Category } from "@/lib/api/user/categories";
import { Button, Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription } from "@esparex/ui";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { BrowseFiltersDrawerPanels, type FilterTab } from "./BrowseFiltersDrawerPanels";
import { usePriceInputs } from "./useFilterSidebar";
import { renderFilterTabs } from './FilterTabs';

export interface BrowseFiltersHeaderTriggerProps {
  inputId?: string;
  inputValue?: string;
  selectedCategory: string;
  categories: Category[];
  searchAriaLabel?: string;
  searchPlaceholder?: string;
  onInputChange?: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onReset: () => void;
  getCategoryValue?: (category: Category) => string;
  activeFilterCount?: number;
  browseType?: PublicBrowseType;
  onTypeChange?: (type: PublicBrowseType) => void;
  minPrice?: number;
  maxPrice?: number;
  onPriceChange?: (min?: number, max?: number) => void;
  deviceCondition?: string;
  onDeviceConditionChange?: (condition: string) => void;
}

export const BrowseFiltersHeaderTrigger = memo(function BrowseFiltersHeaderTrigger({
  inputId: _inputId,
  inputValue: _inputValue,
  selectedCategory,
  categories,
  searchAriaLabel: _searchAriaLabel,
  searchPlaceholder: _searchPlaceholder,
  onInputChange: _onInputChange,
  onCategoryChange,
  onReset,
  getCategoryValue = (category) => category.slug || category.id,
  activeFilterCount = 0,
  browseType,
  onTypeChange,
  minPrice,
  maxPrice,
  onPriceChange,
  deviceCondition,
  onDeviceConditionChange,
}: BrowseFiltersHeaderTriggerProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>("category");

  const {
    minInput: localMin, setMinInput: setLocalMin, maxInput: localMax, setMaxInput: setLocalMax,
  } = usePriceInputs(minPrice, maxPrice);

  const handleApply = () => {
    if (onPriceChange && (localMin !== String(minPrice ?? "") || localMax !== String(maxPrice ?? ""))) {
      const min = localMin ? Number(localMin) : undefined;
      const max = localMax ? Number(localMax) : undefined;
      onPriceChange(min, max);
    }
    setOpen(false);
  };

  const handleClearAll = () => {
    setLocalMin("");
    setLocalMax("");
    onReset();
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          onClickCapture={focusSheetTrigger}
          aria-label="Open search filters"
          className="lg:hidden h-11 px-3 gap-1.5 text-foreground-secondary border-border hover:bg-muted font-normal text-caption rounded-full shadow-none"
        >
          <SlidersHorizontal className="size-4 text-foreground-tertiary" />
          <span className="font-normal">Filters</span>
          {activeFilterCount > 0 ? (
            <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-caption font-bold leading-none text-primary-foreground">
              {activeFilterCount}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        data-keyboard-anchor="top"
        className="h-[var(--visual-viewport-height,100dvh)] w-full sm:max-w-md gap-0 overflow-hidden p-0"
      >
        <SheetTitle className="shrink-0 border-b border-border px-4 py-4 pr-16">Filters</SheetTitle>
        <SheetDescription className="sr-only">Choose listing filters, then apply your price range.</SheetDescription>
        <div className="flex min-h-0 flex-1 flex-col">
          {/* 2-Panel Layout: Left Tabs + Right Options */}
          <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Left Vertical Navigation Tabs */}
          {renderFilterTabs(activeTab, setActiveTab, Boolean(onTypeChange))}

          {/* Right Content Panel */}
          <BrowseFiltersDrawerPanels
            activeTab={activeTab}
            browseType={browseType}
            onTypeChange={onTypeChange}
            onClose={() => setOpen(false)}
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={onCategoryChange}
            getCategoryValue={getCategoryValue}
            localMin={localMin}
            setLocalMin={setLocalMin}
            localMax={localMax}
            setLocalMax={setLocalMax}
            deviceCondition={deviceCondition}
            onDeviceConditionChange={onDeviceConditionChange}
          />
        </div>

        {/* Sticky Bottom Action Footer (Protected from Floating Elements) */}
        <div className="p-3 bg-card border-t border-border flex items-center gap-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            variant="outline"
            onClick={handleClearAll}
            className="flex-1 h-11 md:h-10 text-small font-semibold rounded-xl border-border text-foreground-secondary"
          >
            Clear All
          </Button>
          <Button
            onClick={handleApply}
            className="flex-1 h-11 md:h-10 text-small font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
          >
            Apply Filters
          </Button>
        </div>
      </div>
    </SheetContent>
  </Sheet>
);
});
