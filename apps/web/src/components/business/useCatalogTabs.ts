"use client";
import { useState, useMemo } from "react";
import { buildPublicListingDetailRoute } from "@/lib/publicListingRoutes";
import type { Service } from "@/lib/api/user/businesses";
import type { Ad } from "@/schemas/ad.schema";
import { LISTING_TYPE } from "@esparex/contracts";

export type ListingTab = "ads" | "services" | "spare-parts";

interface CatalogTab {
  key: ListingTab;
  label: string;
  count: number;
  icon?: React.ReactNode;
}

export interface BusinessCatalogTabsProps {
  tabs: CatalogTab[];
  activeTab?: ListingTab;
  effectiveActiveTab: ListingTab;
  onTabChange: (tab: ListingTab) => void;
  activeItems: (Ad | Service)[];
}

export const buildListingHref = (item: Ad | Service): string => {
  const record = item as Record<string, unknown>;
  const id = String(record.id || record._id || "");
  if (!id) return "/search";
  return buildPublicListingDetailRoute({
    id,
    listingType: record.listingType || LISTING_TYPE.AD,
    seoSlug: String(record.seoSlug || ""),
    title: String(record.title || "listing"),
  });
};

export function useCatalogTabs({
  tabs,
  effectiveActiveTab,
  onTabChange,
  activeItems,
}: BusinessCatalogTabsProps) {

  const [query, setQuery] = useState("");

  const filteredItems = useMemo(() => {
    if (!query.trim()) return activeItems;
    const q = query.toLowerCase().trim();
    return activeItems.filter((item) =>
      String(item.title || "").toLowerCase().includes(q) || String(item.category || "").toLowerCase().includes(q)
    );
  }, [activeItems, query]);

    return { tabs, effectiveActiveTab, onTabChange, activeItems, query, setQuery, filteredItems };
}
