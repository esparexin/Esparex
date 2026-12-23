"use client";

import { formatPrice } from "@/lib/formatters";
import { OBJECT_ID_PATTERN } from "@/lib/api/user/listings/listingIdNormalizer";
import { parseBrowseTokenList, resolveBrowseCategorySelection } from "@/lib/browse/browseFilterNormalization";
import type { PublicBrowseRouteParams, PublicBrowseType } from "@/lib/publicBrowseRoutes";
import type { Category } from "@/lib/api/user/categories";
import { LISTING_TYPE_TABS } from "./useListingTypeTabsModel";
import { CONDITION_OPTIONS } from "./useFilterSidebar";

interface FilterPipelineInput {
  browseType: PublicBrowseType;
  selectedCategory: string;
  categories: Category[];
  urlLocationId?: string;
  urlLocationLabel?: string;
  urlRadiusKm?: number;
  minPrice?: number;
  maxPrice?: number;
  deviceCondition?: string;
  brandId?: string;
  modelId?: string;
}

export interface ActiveFilter {
  key: keyof PublicBrowseRouteParams;
  label: string;
  clear: PublicBrowseRouteParams;
}

// The query and global location already have their own controls. Only count
// constraints that can be independently removed from the browse route.
export function computeActiveFilterBadges({
  browseType, selectedCategory, categories, urlLocationId, urlLocationLabel,
  urlRadiusKm, minPrice, maxPrice, deviceCondition, brandId, modelId,
}: FilterPipelineInput): ActiveFilter[] {
  const badges: ActiveFilter[] = [];
  const type = LISTING_TYPE_TABS.find(tab => tab.id === browseType);
  if (type && type.id !== "all") {
    badges.push({ key: "type", label: type.label, clear: { type: "all" } });
  }
  const category = resolveBrowseCategorySelection(selectedCategory, categories);
  if (category.categoryId) {
    badges.push({ key: "category", label: category.label || "Selected category", clear: { category: undefined } });
  }
  if (urlLocationId) {
    badges.push({
      key: "locationId",
      label: urlLocationLabel || "Selected location",
      clear: { locationId: undefined, location: undefined, radiusKm: undefined },
    });
    if (urlRadiusKm) {
      badges.push({ key: "radiusKm", label: `Within ${urlRadiusKm} km`, clear: { radiusKm: undefined } });
    }
  }
  const min = minPrice !== undefined && minPrice >= 0 ? formatPrice(minPrice) : undefined;
  const max = maxPrice !== undefined && maxPrice >= 0 ? formatPrice(maxPrice) : undefined;
  if (min || max) {
    const label = min && max ? `${min}–${max}` : min ? `From ${min}` : `Up to ${max}`;
    badges.push({ key: "minPrice", label, clear: { minPrice: undefined, maxPrice: undefined } });
  }
  const condition = CONDITION_OPTIONS.find(option => option.id === deviceCondition);
  if (condition) {
    badges.push({ key: "condition", label: condition.label, clear: { condition: undefined } });
  }
  const brands = parseBrowseTokenList(brandId);
  if (brands.length) {
    const label = brands.some(token => OBJECT_ID_PATTERN.test(token))
      ? brands.length === 1 ? "Selected brand" : `${brands.length} brands`
      : brands.join(", ");
    badges.push({ key: "brands", label, clear: { brands: undefined } });
  }
  if (modelId) {
    const label = OBJECT_ID_PATTERN.test(modelId) ? "Selected model" : modelId;
    badges.push({ key: "modelId", label, clear: { modelId: undefined } });
  }
  return badges;
}

export function useBrowseFilterPipeline(input: FilterPipelineInput) {
  const activeFilterBadges = computeActiveFilterBadges(input);
  return { activeFilterBadges, activeFilterCount: activeFilterBadges.length };
}
