"use client";
import { cn } from "@/lib/utils";
import { Button, Input, Search, X } from "@esparex/ui";
import { useCatalogTabs } from './useCatalogTabs';

export function renderCatalogListings(catalogTabsState: NonNullable<ReturnType<typeof useCatalogTabs>>, activeTabLabel: string) {
    const { tabs, effectiveActiveTab, onTabChange, showSearch, query, setQuery, searchRef, clearSearch } = catalogTabsState;
    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 w-full min-w-0">
          {tabs.length === 1 ? (
            <h2 id={`tab-${effectiveActiveTab}`} className="text-body-lg font-semibold">{activeTabLabel}</h2>
          ) : (
            <div
              role="tablist"
              aria-label="Store catalog categories"
              className="flex w-full border-b border-border sm:w-auto"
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
                    aria-controls="store-catalog-panel"
                    tabIndex={isActive ? 0 : -1}
                    onKeyDown={(e) => {
                      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
                      e.preventDefault();
                      const nextTab = e.key === "Home" ? tabs[0] : e.key === "End" ? tabs[tabs.length - 1]
                        : tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
                      if (nextTab && nextTab.key !== effectiveActiveTab) {
                        onTabChange(nextTab.key);
                        setQuery("");
                        document.getElementById(`tab-${nextTab.key}`)?.focus();
                      }
                    }}
                    onClick={() => {
                      if (isActive) return;
                      onTabChange(tab.key);
                      setQuery("");
                    }}
                    className={cn(
                      "min-h-11 flex-1 whitespace-nowrap border-b-2 px-1 text-small font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-4",
                      isActive ? "border-primary text-primary" : "border-transparent text-foreground-secondary hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Quick In-Store Filter */}
          {showSearch && (
            <div className="relative w-full sm:w-56 shrink-0">
              <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 size-[theme(spacing[3.5])] text-muted-foreground pointer-events-none" />
              <Input
                ref={searchRef}
                type="text"
                placeholder={`Search in ${activeTabLabel.toLowerCase()}`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-11 w-full rounded-xl pl-9 pr-11"
                aria-label={`Search in ${activeTabLabel.toLowerCase()}`}
              />
              {query && (
                <Button variant="ghost" size="icon"
                  type="button"
                  onClick={clearSearch}
                  className="absolute right-0 top-0 size-11 rounded-xl"
                  aria-label="Clear search"
                >
                  <X className="size-[theme(spacing[3.5])]" />
                </Button>
              )}
            </div>
          )}
        </div>
    );
}
