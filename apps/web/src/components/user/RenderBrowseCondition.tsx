"use client";
import { ChevronDown } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { Input } from "@esparex/ui";
import { Label } from "@esparex/ui";
import { cn } from "@/lib/utils";
import { useFilterSidebar } from './useFilterSidebar';

export function renderBrowseCondition(filterSidebarState: NonNullable<ReturnType<typeof useFilterSidebar>>) {
    const { minInput, setMinInput, maxInput, setMaxInput, priceExpanded, setPriceExpanded, handleApplyPrice } = filterSidebarState;
    return (
        <div className="space-y-3 border-b border-border/60 pb-4">
          <button
            type="button"
            aria-expanded={priceExpanded}
            aria-controls="filter-price-section"
            onClick={() => setPriceExpanded(!priceExpanded)}
            className="flex w-full items-center justify-between text-caption font-bold uppercase tracking-wider text-foreground hover:text-primary transition-colors cursor-pointer"
          >
            <span>Price Range (₹)</span>
            <ChevronDown className={cn("size-4 transition-transform text-foreground-subtle", !priceExpanded && "-rotate-90")} />
          </button>

          {priceExpanded && (
            <div id="filter-price-section" className="space-y-3 pt-1">
              <div className="flex items-center gap-2">
                <div className="space-y-1 flex-1">
                  <Label htmlFor="sidebar-min-price" className="text-caption text-foreground font-medium">Min</Label>
                  <Input
                    id="sidebar-min-price"
                    type="number"
                    placeholder="₹ Min"
                    value={minInput}
                    onChange={(e) => setMinInput(e.target.value)}
                    className="h-10 text-body-lg md:text-body font-normal rounded-xl border-border bg-background"
                  />
                </div>
                <span className="text-foreground pt-4">-</span>
                <div className="space-y-1 flex-1">
                  <Label htmlFor="sidebar-max-price" className="text-caption text-foreground font-medium">Max</Label>
                  <Input
                    id="sidebar-max-price"
                    type="number"
                    placeholder="₹ Max"
                    value={maxInput}
                    onChange={(e) => setMaxInput(e.target.value)}
                    className="h-10 text-body-lg md:text-body font-normal rounded-xl border-border bg-background"
                  />
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={handleApplyPrice} className="w-full h-9 text-small font-semibold rounded-xl border-border bg-secondary hover:bg-secondary/80 min-h-[36px] cursor-pointer">
                Apply Price
              </Button>
            </div>
          )}
        </div>
    );
}
