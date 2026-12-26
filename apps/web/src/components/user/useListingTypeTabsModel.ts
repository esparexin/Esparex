"use client";
import { useCallback, useRef } from "react";
import { Sparkles, Smartphone, Wrench, Cpu } from "@esparex/ui";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";

export interface ListingTypeTabItem {
  id: PublicBrowseType;
  label: string;
  shortLabel?: string;
  icon: typeof Sparkles;
  ariaLabel: string;
}

export const LISTING_TYPE_TABS: readonly ListingTypeTabItem[] = [
  {
    id: "all",
    label: "All Listings",
    shortLabel: "All",
    icon: Sparkles,
    ariaLabel: "Filter by all listings",
  },
  {
    id: "ad",
    label: "Devices",
    icon: Smartphone,
    ariaLabel: "Filter by devices",
  },
  {
    id: "service",
    label: "Services",
    icon: Wrench,
    ariaLabel: "Filter by repair services",
  },
  {
    id: "spare_part",
    label: "Spare Parts",
    icon: Cpu,
    ariaLabel: "Filter by spare parts",
  },
] as const;

export interface ListingTypeTabsProps {
  activeType: PublicBrowseType;
  onTypeChange: (type: PublicBrowseType) => void;
  counts?: Partial<Record<PublicBrowseType, number>>;
  className?: string;
  compact?: boolean;
  showIcons?: boolean;
}

export function useListingTypeTabsModel({
  activeType,
  onTypeChange,
  counts,
  className,
  compact = false,
  showIcons = false,
}: ListingTypeTabsProps) {

  const tabRefs = useRef<Map<PublicBrowseType, HTMLButtonElement>>(new Map());

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
      let targetIndex = -1;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        targetIndex = (currentIndex + 1) % LISTING_TYPE_TABS.length;
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        targetIndex = (currentIndex - 1 + LISTING_TYPE_TABS.length) % LISTING_TYPE_TABS.length;
      } else if (e.key === "Home") {
        e.preventDefault();
        targetIndex = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        targetIndex = LISTING_TYPE_TABS.length - 1;
      }

      if (targetIndex >= 0 && targetIndex < LISTING_TYPE_TABS.length) {
        const targetTab = LISTING_TYPE_TABS[targetIndex];
        if (targetTab) {
          onTypeChange(targetTab.id);
          const button = tabRefs.current.get(targetTab.id);
          button?.focus();
        }
      }
    },
    [onTypeChange]
  );

    return { activeType, onTypeChange, counts, className, compact, showIcons, tabRefs, handleKeyDown };
}
