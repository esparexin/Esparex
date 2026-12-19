"use client";
import { Input, Label } from "@esparex/ui";
import { type BrowseFiltersDrawerPanelsProps } from './browseFiltersDrawerPanelsTypes';

export function renderBrowseDrawerFilters(props: BrowseFiltersDrawerPanelsProps) {
    const { localMin, setLocalMin, localMax, setLocalMax } = props;
    return (
        <div className="space-y-4">
          <p className="text-caption font-bold text-foreground-subtle uppercase tracking-wider">
            Price Range (₹)
          </p>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-body text-muted-foreground font-medium pointer-events-none">
                ₹
              </span>
              <Label htmlFor="drawer-min-price" className="sr-only">Minimum price in rupees</Label>
              <Input
                id="drawer-min-price"
                type="number"
                placeholder="Min"
                value={localMin}
                onChange={(e) => setLocalMin(e.target.value)}
                className="h-11 pl-7 text-body-lg md:text-body placeholder:text-foreground-subtle rounded-xl border-input"
              />
            </div>
            <span className="text-muted-foreground text-caption">-</span>
            <div className="relative min-w-0 flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-body text-muted-foreground font-medium pointer-events-none">
                ₹
              </span>
              <Label htmlFor="drawer-max-price" className="sr-only">Maximum price in rupees</Label>
              <Input
                id="drawer-max-price"
                type="number"
                placeholder="Max"
                value={localMax}
                onChange={(e) => setLocalMax(e.target.value)}
                className="h-11 pl-7 text-body-lg md:text-body placeholder:text-foreground-subtle rounded-xl border-input"
              />
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <p className="text-caption font-semibold text-muted-foreground">Quick Presets</p>
            <div className="flex flex-wrap gap-2">
              {[
                { label: "Under ₹5,000", min: "", max: "5000" },
                { label: "₹5k - ₹15k", min: "5000", max: "15000" },
                { label: "₹15k - ₹30k", min: "15000", max: "30000" },
                { label: "Above ₹30k", min: "30000", max: "" },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setLocalMin(preset.min);
                    setLocalMax(preset.max);
                  }}
                  className="px-3 py-2 min-h-11 rounded-full border border-border text-caption font-medium text-foreground-secondary hover:border-primary hover:bg-muted transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
    );
}
