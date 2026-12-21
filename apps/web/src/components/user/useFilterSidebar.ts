"use client";
import { useState } from "react";
import type { Category } from "@/lib/api/user/categories";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";

export interface BrowseFilterSidebarProps {
  categories: Category[];
  selectedCategory: string;
  onCategoryChange: (categorySlugOrId: string) => void;
  brandId?: string;
  onBrandChange?: (brandId: string) => void;
  browseType?: PublicBrowseType;
  onTypeChange?: (type: PublicBrowseType) => void;
  minPrice?: number;
  maxPrice?: number;
  onPriceChange?: (min?: number, max?: number) => void;
  deviceCondition?: string;
  onDeviceConditionChange?: (condition: string) => void;
  onReset: () => void;
  activeFilterCount?: number;
  className?: string;
}

export const CONDITION_OPTIONS = [
  { id: "power_on", label: "Powers On" },
  { id: "power_off", label: "Powers Off" },
] as const;

export function usePriceInputs(minPrice?: number, maxPrice?: number) {
  const [minInput, setMinInput] = useState(String(minPrice ?? ""));
  const [maxInput, setMaxInput] = useState(String(maxPrice ?? ""));
  const [applied, setApplied] = useState({ minPrice, maxPrice });
  if (applied.minPrice !== minPrice || applied.maxPrice !== maxPrice) {
    setApplied({ minPrice, maxPrice });
    setMinInput(String(minPrice ?? ""));
    setMaxInput(String(maxPrice ?? ""));
  }
  return { minInput, maxInput, setMinInput, setMaxInput };
}

export function useFilterSidebar({
  categories,
  selectedCategory,
  onCategoryChange,
  browseType,
  onTypeChange,
  deviceCondition,
  onDeviceConditionChange,
  minPrice,
  maxPrice,
  onPriceChange,
  onReset,
  activeFilterCount = 0,
  className,
}: BrowseFilterSidebarProps) {

  const { minInput, maxInput, setMinInput, setMaxInput } = usePriceInputs(minPrice, maxPrice);
  const [categoryExpanded, setCategoryExpanded] = useState(true);
  const [conditionExpanded, setConditionExpanded] = useState(true);
  const [priceExpanded, setPriceExpanded] = useState(true);

  const handleApplyPrice = () => {
    const min = minInput ? Number(minInput) : undefined;
    const max = maxInput ? Number(maxInput) : undefined;
    if (onPriceChange) {
      onPriceChange(min, max);
    }
  };

    return {
        categories, selectedCategory, onCategoryChange, browseType, onTypeChange, deviceCondition,
        onDeviceConditionChange, onReset, activeFilterCount, className, minInput, setMinInput, maxInput,
        setMaxInput, categoryExpanded, setCategoryExpanded, conditionExpanded, setConditionExpanded,
        priceExpanded, setPriceExpanded, handleApplyPrice,
    };
}
