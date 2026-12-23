"use client";
import { BrowseFiltersHeaderTrigger } from "@/components/user/BrowseFiltersBar";
import { BrowseFilterSidebar } from "@/components/user/BrowseFilterSidebar";
import { BrowseResultsPanel } from "@/components/user/BrowseResultsPanel";
import { type BrowseListingsViewProps } from './browseTypes';
import { useBrowseResults } from './useBrowseResults';
import { useBrowseFilters } from './useBrowseFilters';

export { type BrowseBuildFiltersArgs } from './browseTypes';
export function BrowseListingsView<TItem, TFilters>(props: BrowseListingsViewProps<TItem, TFilters>) {
    const browseResultsState = useBrowseResults<TItem, TFilters>(props);
    const browseFiltersState = useBrowseFilters<TItem, TFilters>(browseResultsState);
    const {
        browseType, emptyTitle, getEmptyDescription, renderCard, getItemKey, VirtualizedListComponent,
        virtualizationThreshold, query, selectedCategory, sort, view, loading, error, hasMore, total,
        categories, items, activeFilterCount, activeFilterBadges, handleCategoryChange,
        handleSortChange, setView, handleReset, handleLoadMore, handleRetry,
    } = browseResultsState;
    const {
        deviceConditionParam, minPrice, maxPrice, handlePriceChange, handleConditionChange,
        handleTypeChange, categoryName, locationLabel, sharedFilterProps,
    } = browseFiltersState;

  return (
    <div className="bg-muted/40 pb-6">
      <BrowseResultsPanel
        items={items}
        total={total}
        sort={sort}
        view={view}
        loading={loading}
        error={error}
        hasMore={hasMore}
        query={query}
        categoryName={categoryName}
        locationLabel={locationLabel}
        browseType={browseType}
        onTypeChange={handleTypeChange}
        sidebarNode={
          <BrowseFilterSidebar
            browseType={browseType}
            onTypeChange={handleTypeChange}
            categories={categories}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onPriceChange={handlePriceChange}
            deviceCondition={deviceConditionParam}
            onDeviceConditionChange={handleConditionChange}
            onReset={handleReset}
            activeFilterCount={activeFilterCount}
          />
        }
        filterNode={
          <BrowseFiltersHeaderTrigger
            {...sharedFilterProps}
            browseType={browseType}
            onTypeChange={handleTypeChange}
            activeFilterCount={activeFilterCount}
          />
        }
        activeFilterCount={activeFilterCount}
        activeFilterBadges={activeFilterBadges}
        onRemoveFilter={browseResultsState.updateBrowse}
        onSortChange={handleSortChange}
        onViewChange={setView}
        onRetry={handleRetry}
        onReset={handleReset}
        onLoadMore={handleLoadMore}
        emptyTitle={emptyTitle}
        getEmptyDescription={getEmptyDescription}
        renderCard={renderCard}
        getItemKey={getItemKey}
        VirtualizedListComponent={VirtualizedListComponent}
        virtualizationThreshold={virtualizationThreshold}
      />
    </div>
  );
}
