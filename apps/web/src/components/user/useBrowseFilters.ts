"use client";
import { useCallback } from "react";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
import type { Category } from "@/lib/api/user/categories";
import type { PublicBrowseType } from "@/lib/publicBrowseRoutes";
import { useBrowseResults } from './useBrowseResults';

export function useBrowseFilters<TItem, TFilters>(browseResultsState: ReturnType<typeof useBrowseResults<TItem, TFilters>>) {
    const {
        browseType, searchAriaLabel, searchPlaceholder, inputId, getCategoryValue, inputClassName,
        selectTriggerClassName, location, minPrice, maxPrice, deviceCondition: deviceConditionParam, selectedCategory, categories,
        handleCategoryChange, handleInputChange, query, updateBrowse, handleReset,
    } = browseResultsState;

  const handlePriceChange = useCallback(
    (min?: number, max?: number) => updateBrowse({ minPrice: min, maxPrice: max }),
    [updateBrowse]
  );

  const handleConditionChange = useCallback(
    (condition: string) => updateBrowse({ condition }),
    [updateBrowse]
  );

  const handleTypeChange = useCallback(
    (type: PublicBrowseType) => updateBrowse({ type }),
    [updateBrowse]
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
    selectedCategory,
    categories,
    searchAriaLabel,
    searchPlaceholder,
    inputValue: query,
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
