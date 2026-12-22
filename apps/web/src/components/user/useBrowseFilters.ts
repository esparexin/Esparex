"use client";
import { useCallback } from "react";
import { resolveListingLocationLabel } from "@/lib/listings/listingPresentation";
import { resolveBrowseCategorySelection } from "@/lib/browse/browseFilterNormalization";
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

  const categoryName = selectedCategory && selectedCategory !== "all"
    ? resolveBrowseCategorySelection(selectedCategory, categories).label
    : undefined;
  const isCountryLevel = location?.level === "country" || (!location?.city && !location?.state);
  const locationLabel = isCountryLevel ? null : resolveListingLocationLabel(location, "brief", "");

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
