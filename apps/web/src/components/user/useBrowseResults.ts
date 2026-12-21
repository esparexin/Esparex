"use client";
import { useLocationData } from "@/context/LocationContext";
import { useBrowseListingsController } from "@/components/user/useBrowseListingsController";
import { type BrowseListingsViewProps } from './browseTypes';

export function useBrowseResults<TItem, TFilters>({
  browseType,
  initialCategory,
  initialSearchQuery = "",
  initialResults,
  initialCategories,
  logScope,
  loadErrorMessage,
  buildFilters,
  fetchPage,
  searchAriaLabel,
  searchPlaceholder,
  inputId,
  getCategoryValue,
  respectMobileChromePolicy: _respectMobileChromePolicy,
  inputClassName,
  selectTriggerClassName,
  emptyTitle,
  getEmptyDescription,
  renderCard,
  getItemKey,
  VirtualizedListComponent,
  virtualizationThreshold,
}: BrowseListingsViewProps<TItem, TFilters>) {

  const { location } = useLocationData();
  const {
    query,
    minPrice, maxPrice, deviceCondition,
    selectedCategory,
    sort,
    view,
    loading,
    error,
    hasMore,
    total,
    categories,
    items,
    activeFilterCount,
    activeFilterBadges,
    handleCategoryChange,
    handleSortChange,
    setView,
    updateBrowse, handleInputChange,
    handleReset,
    handleLoadMore,
    handleRetry,
  } = useBrowseListingsController<TItem, TFilters>({
    browseType,
    initialCategory,
    initialSearchQuery,
    initialResults,
    initialCategories,
    logScope,
    loadErrorMessage,
    buildFilters,
    fetchPage,
  });

    return {
        browseType, searchAriaLabel, searchPlaceholder, inputId, getCategoryValue, inputClassName,
        selectTriggerClassName, emptyTitle, getEmptyDescription, renderCard, getItemKey,
        VirtualizedListComponent, virtualizationThreshold, location, query, minPrice, maxPrice, deviceCondition,
        selectedCategory, sort, view, loading, error, hasMore, total, categories, items,
        activeFilterCount, activeFilterBadges, handleCategoryChange, handleSortChange, setView,
        updateBrowse, handleInputChange, handleReset, handleLoadMore, handleRetry,
    };
}
