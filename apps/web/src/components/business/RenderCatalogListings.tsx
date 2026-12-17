"use client";
import { cn } from "@/lib/utils";
import { Search, X } from "@esparex/ui";
import { useCatalogTabs } from './useCatalogTabs';

export function renderCatalogListings(catalogTabsState: NonNullable<ReturnType<typeof useCatalogTabs>>, activeTabLabel: string) {
    const { tabs, effectiveActiveTab, onTabChange, activeItems, query, setQuery } = catalogTabsState;
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 w-full min-w-0">
          <div className="w-full sm:w-auto min-w-0">
            <div
              role="tablist"
              aria-label="Store catalog categories"
              className="flex sm:inline-flex items-center gap-1 sm:gap-1.5 p-1 bg-muted/50 rounded-2xl border border-border/70 w-full sm:w-auto"
            >
              {tabs.map((tab, idx) => {
                const isActive = effectiveActiveTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    id={`tab-${tab.key}`}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    aria-controls={`tabpanel-${tab.key}`}
                    tabIndex={isActive ? 0 : -1}
                    onKeyDown={(e) => {
                      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                      e.preventDefault();
                      const nextTab = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
                      if (nextTab) {
                        onTabChange(nextTab.key);
                        setQuery("");
                        document.getElementById(`tab-${nextTab.key}`)?.focus();
                      }
                    }}
                    onClick={() => {
                      onTabChange(tab.key);
                      setQuery("");
                    }}
                    className={cn(
                      "flex-1 sm:flex-initial text-center px-3 sm:px-4 py-2 rounded-xl text-caption font-semibold transition-all whitespace-nowrap cursor-pointer select-none truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
                      isActive
                        ? "bg-card text-foreground shadow-sm border border-border font-bold"
                        : "text-foreground-secondary hover:text-foreground hover:bg-muted/60"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick In-Store Filter */}
          {activeItems.length > 3 && (
            <div className="relative w-full sm:w-56 shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-[theme(spacing[3.5])] text-muted-foreground pointer-events-none" />
              <input
                type="text"
                placeholder={`Search in ${activeTabLabel.toLowerCase()}...`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-8 pr-7 h-9 sm:h-[38px] text-body-lg md:text-body bg-card border border-border rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none placeholder:text-muted-foreground transition-all"
                aria-label={`Search in ${activeTabLabel.toLowerCase()}`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
                  aria-label="Clear search"
                >
                  <X className="size-[theme(spacing[3.5])]" />
                </button>
              )}
            </div>
          )}
        </div>
    );
}
