"use client";
import { AdCardList } from "@/components/user/ad-card";
import type { Ad } from "@/schemas/ad.schema";
import { Button } from "@esparex/ui";
import { type BusinessCatalogTabsProps, useCatalogTabs, buildListingHref } from './useCatalogTabs';
import { renderCatalogListings } from './RenderCatalogListings';

export { type ListingTab } from './useCatalogTabs';
export function BusinessCatalogTabs(props: BusinessCatalogTabsProps) {
    const catalogTabsState = useCatalogTabs(props);
    const { tabs, effectiveActiveTab, query, clearSearch, filteredItems } = catalogTabsState;

  if (tabs.length === 0) {
    return (
      <p className="border-t border-border py-5 text-body text-foreground-secondary">
        This store has no active listings right now.
      </p>
    );
  }

  const activeTabLabel = tabs.find((t) => t.key === effectiveActiveTab)?.label || "Products";

  return (
    <div className="flex flex-col gap-3 sm:gap-4 w-full min-w-0">
      {/* Tab Segment Controls & In-Store Search Row */}
      {renderCatalogListings(catalogTabsState, activeTabLabel)}

      {/* Tab Panel Content */}
      <div id="store-catalog-panel" role={tabs.length > 1 ? "tabpanel" : "region"} aria-labelledby={`tab-${effectiveActiveTab}`}>
        {filteredItems.length > 0 ? (
          <div className="flex flex-col gap-2.5 sm:gap-3">
            {filteredItems.map((item, index) => {
              const record = item as Record<string, unknown>;
              const id = String(record.id || record._id || "");
              return <AdCardList key={id} ad={item as Ad} href={buildListingHref(item)} priority={index < 4} />;
            })}
          </div>
        ) : (
          <div className="space-y-3 py-5 text-center">
            <p role="status" className="break-words text-body text-foreground-secondary">
              No matches for “{query}”
            </p>
            <Button variant="outline" onClick={clearSearch}>Clear filter</Button>
          </div>
        )}
      </div>
    </div>
  );
}
