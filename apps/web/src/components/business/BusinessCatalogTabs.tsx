"use client";
import Link from "next/link";
import { AdCardList } from "@/components/user/ad-card";
import type { Ad } from "@/schemas/ad.schema";
import { Button, Card, CardContent, LayoutGrid } from "@esparex/ui";
import { type BusinessCatalogTabsProps, useCatalogTabs, buildListingHref } from './useCatalogTabs';
import { renderCatalogListings } from './RenderCatalogListings';

export { type ListingTab } from './useCatalogTabs';
export function BusinessCatalogTabs(props: BusinessCatalogTabsProps) {
    const catalogTabsState = useCatalogTabs(props);
    const { tabs, effectiveActiveTab, query, setQuery, filteredItems } = catalogTabsState;

  if (tabs.length === 0) {
    return (
      <Card className="rounded-2xl border-border shadow-sm bg-card">
        <CardContent className="py-12 text-center text-caption text-foreground-subtle font-medium">
          This store does not have any live public listings yet.
        </CardContent>
      </Card>
    );
  }

  const activeTabLabel = tabs.find((t) => t.key === effectiveActiveTab)?.label || "Products";

  return (
    <div className="flex flex-col gap-3 sm:gap-4 w-full min-w-0">
      {/* Tab Segment Controls & In-Store Search Row */}
      {renderCatalogListings(catalogTabsState, activeTabLabel)}

      {/* Tab Panel Content */}
      <div id={`tabpanel-${effectiveActiveTab}`} role="tabpanel" aria-labelledby={`tab-${effectiveActiveTab}`}>
        {filteredItems.length > 0 ? (
          <div className="flex flex-col gap-2.5 sm:gap-3">
            {filteredItems.map((item, index) => {
              const record = item as Record<string, unknown>;
              const id = String(record.id || record._id || "");
              return <AdCardList key={id} ad={item as Ad} href={buildListingHref(item)} priority={index < 4} />;
            })}
          </div>
        ) : effectiveActiveTab === "ads" && !query ? (
          <div className="flex items-center justify-center py-10 sm:py-14">
            <Button asChild className="h-10 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-caption font-semibold shadow-sm cursor-pointer">
              <Link href="/post-ad">Post Free Ad</Link>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center rounded-2xl border border-border bg-card shadow-sm">
            <div className="size-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
              <LayoutGrid className="size-5" />
            </div>
            <div className="space-y-1">
              <p className="font-semibold text-foreground text-body">
                {query ? `No items found matching "${query}"` : `No ${activeTabLabel.toLowerCase()} currently available.`}
              </p>
              <p className="text-caption text-foreground-subtle max-w-xs leading-relaxed">
                {query ? "Try checking for typos or searching a different keyword." : "Check back later or browse other categories."}
              </p>
            </div>
            {query && (
              <Button variant="outline" size="sm" onClick={() => setQuery("")} className="h-8 rounded-lg text-caption font-semibold mt-1">
                Clear filter
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
