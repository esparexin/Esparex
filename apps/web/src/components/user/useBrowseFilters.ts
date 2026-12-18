"use client";
import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
import type { Category } from "@/lib/api/user/categories";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { useBrowseResults } from './useBrowseResults';

export function useBrowseFilters<TItem, TFilters>(browseResultsState: ReturnType<typeof useBrowseResults<TItem, TFilters>>) {
    const {
        browseType, searchAriaLabel, searchPlaceholder, inputId, getCategoryValue, inputClassName,
        selectTriggerClassName, location, inputValue, selectedCategory, categories,
        handleCategoryChange, handleInputChange, handleReset,
    } = browseResultsState;

  const router = useRouter();
  const searchParams = useSearchParams();
  const minPriceParam = searchParams.get("minPrice");
  const maxPriceParam = searchParams.get("maxPrice");
  const deviceConditionParam = searchParams.get("condition") || searchParams.get("deviceCondition") || "";

  const minPrice = minPriceParam ? Number.parseInt(minPriceParam, 10) : undefined;
  const maxPrice = maxPriceParam ? Number.parseInt(maxPriceParam, 10) : undefined;

  const updateFiltersInUrl = useCallback(
    (updates: Record<string, string | number | undefined | null>) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()));
      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "" || value === "all") {
          current.delete(key);
        } else {
          current.set(key, String(value));
        }
      });
      const search = current.toString();
      const queryStr = search ? `?${search}` : "";
      router.push(`${window.location.pathname}${queryStr}`, { scroll: false });
    },
    [router, searchParams]
  );

  const handlePriceChange = useCallback(
    (min?: number, max?: number) => {
      updateFiltersInUrl({ minPrice: min, maxPrice: max });
    },
    [updateFiltersInUrl]
  );

  const handleConditionChange = useCallback(
    (cond: string) => {
      updateFiltersInUrl({ condition: cond });
    },
    [updateFiltersInUrl]
  );

  const handleTypeChange = useCallback(
    (type: PublicBrowseType) => {
      updateFiltersInUrl({ type: type === "all" ? undefined : type, page: undefined });
    },
    [updateFiltersInUrl]
  );

  const selectedCategoryObj = categories.find((c: Category) =>
    getCategoryValue
      ? getCategoryValue(c) === selectedCategory
      : c.id === selectedCategory || c.name === selectedCategory
  );
  const categoryName = selectedCategoryObj?.name || (selectedCategory && selectedCategory !== "all" ? selectedCategory : undefined);
  const isCountryLevel = location?.level === "country" || (!location?.city && !location?.state);
  const rawLocationLabel = resolveListingLocationLabel(location, "brief");
  const locationLabel = isCountryLevel || rawLocationLabel === "Location unavailable" ? null : rawLocationLabel;

  const sharedFilterProps = {
    inputId,
    inputValue,
    selectedCategory,
    categories,
    searchAriaLabel,
    searchPlaceholder,
    onInputChange: handleInputChange,
    onCategoryChange: handleCategoryChange,
    onReset: handleReset,
    getCategoryValue,
    inputClassName,
    selectTriggerClassName,
    minPrice,
    maxPrice,
    onPriceChange: handlePriceChange,
    deviceCondition: deviceConditionParam,
    onDeviceConditionChange: handleConditionChange,
    browseType,
    onTypeChange: handleTypeChange,
  };

    return {
        deviceConditionParam, minPrice, maxPrice, handlePriceChange, handleConditionChange,
        handleTypeChange, categoryName, locationLabel, sharedFilterProps,
    };
}
