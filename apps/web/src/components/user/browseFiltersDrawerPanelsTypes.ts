"use client";
import type { Category } from "@/lib/api/user/categories";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";

export type FilterTab = "type" | "category" | "budget" | "condition";

export interface BrowseFiltersDrawerPanelsProps {
  activeTab: FilterTab;
  browseType?: PublicBrowseType;
  onTypeChange?: (type: PublicBrowseType) => void;
  onClose: () => void;
  categories: Category[];
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  getCategoryValue: (category: Category) => string;
  localMin: string;
  setLocalMin: (value: string) => void;
  localMax: string;
  setLocalMax: (value: string) => void;
  deviceCondition?: string;
  onDeviceConditionChange?: (condition: string) => void;
}
