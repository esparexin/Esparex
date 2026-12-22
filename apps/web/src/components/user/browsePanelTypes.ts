"use client";
import { type ComponentType, type ReactNode } from "react";
import type { SortOption } from "@/components/search/SearchResultsHeader";
import type { ActiveFilter } from "./useBrowseFilterPipeline";
import type { PublicBrowseRouteParams, PublicBrowseType } from "@/lib/publicBrowseRoutes";

type BrowseVirtualizedListProps<TItem> = {
  items: TItem[];
  view: "grid" | "list";
};

export interface BrowseResultsContentProps<TItem> {
  emptyTitle: string;
  getEmptyDescription: (query: string) => string;
  renderCard: (item: TItem, view: "grid" | "list", index: number) => ReactNode;
  getItemKey: (item: TItem) => string | number;
  VirtualizedListComponent?: ComponentType<BrowseVirtualizedListProps<TItem>>;
  virtualizationThreshold?: number;
}

export interface BrowseResultsPanelProps<TItem>
  extends BrowseResultsContentProps<TItem> {
  items: TItem[];
  total: number;
  sort: SortOption;
  view: "grid" | "list";
  loading: boolean;
  error: string | null;
  hasMore: boolean;
  query: string;
  filterNode?: ReactNode;
  sidebarNode?: ReactNode;
  browseType?: PublicBrowseType;
  onTypeChange?: (value: PublicBrowseType) => void;
  categoryName?: string | null;
  locationLabel?: string | null;
  activeFilterCount?: number;
  activeFilterBadges: ActiveFilter[];
  onRemoveFilter: (changes: PublicBrowseRouteParams) => void;
  onSortChange: (value: SortOption) => void;
  onViewChange: (value: "grid" | "list") => void;
  onRetry: () => void;
  onReset: () => void;
  onLoadMore: () => void;
}
