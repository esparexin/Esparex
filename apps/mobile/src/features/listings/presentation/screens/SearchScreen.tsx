import { FlatList, View, StyleSheet } from 'react-native';
import { Screen, Container } from '@esparex/mobile-ui';
import { SearchBar } from '../components/SearchBar';
import { CategoryChips } from '../components/CategoryChips';
import { FilterBar } from '../components/FilterBar';
import { FilterModal } from '../components/FilterModal';
import { ListingSkeleton } from '../components/ListingSkeleton';
import { RecentSearchesSection } from '../components/RecentSearchesSection';
import { TrendingSearchesSection } from '../components/TrendingSearchesSection';
import { EmptyState } from '../../../common/components/EmptyState';
import { ErrorState } from '../../../common/components/ErrorState';
import { useMarketplaceSearch } from '../components/UseMarketplaceSearch';

export const SearchScreen = () => {
    const marketplaceSearchState = useMarketplaceSearch();
    const {
        insets, isFilterModalOpen, setIsFilterModalOpen, query, debouncedQuery, filters,
        activeFilterCount, hasSearchFilter, setFilters, handleQueryChange, handleClear,
        handleClearFilters, handleSelectCategory, handleRemoveSort, handleRemoveCondition,
        handleRemovePrice, handleRemoveVerifiedOnly, isLoading, isError, refetch, fetchNextPage,
        hasNextPage, isFetchingNextPage, recentSearches, handleSearchSubmit,
        handleSelectRecentOrTrending, handleRemoveRecentSearch, handleClearAllRecentSearches,
        renderItem, keyExtractor, listings,
    } = marketplaceSearchState;

  const renderContent = () => {
    if (!hasSearchFilter) {
      return (
        <View className="flex-1 px-4 py-4">
          <RecentSearchesSection
            recentSearches={recentSearches}
            onSelect={handleSelectRecentOrTrending}
            onRemove={handleRemoveRecentSearch}
            onClearAll={handleClearAllRecentSearches}
          />
          <TrendingSearchesSection onSelect={handleSelectRecentOrTrending} />
        </View>
      );
    }

    if (isError) {
      return <ErrorState onRetry={refetch} />;
    }

    if (isLoading && listings.length === 0) {
      return (
        <View className="px-3 py-2 flex-row flex-wrap justify-between">
          {[1, 2, 3, 4].map((key) => (
            <View key={key} className="w-[48%]">
              <ListingSkeleton key={key} />
            </View>
          ))}
        </View>
      );
    }

    return (
      <FlatList
        data={listings}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        numColumns={2}
        columnWrapperStyle={{ justifyContent: 'space-between', gap: 10 }}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews={true}
        windowSize={5}
        maxToRenderPerBatch={6}
        initialNumToRender={6}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <EmptyState
            title="No Listings Found"
            description={
              debouncedQuery
                ? `No items match your search for "${debouncedQuery}".`
                : 'No items match the selected filter criteria.'
            }
            icon="Search"
          />
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="py-4">
              <ListingSkeleton />
            </View>
          ) : null
        }
      />
    );
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container padded={false} className="flex-1">
        {/* Search Bar Input */}
        <View className="px-4 pt-2 pb-1 bg-card">
          <SearchBar
            value={query}
            onChangeText={handleQueryChange}
            onSubmit={handleSearchSubmit}
            onClear={handleClear}
            placeholder="Search parts, models, brands…"
          />
        </View>

        {/* 1-Tap Category Filter Chips */}
        <CategoryChips
          selectedCategoryId={filters.categoryId}
          onSelectCategory={handleSelectCategory}
        />

        {/* Active Filter Bar & Actions */}
        <FilterBar
          filters={filters}
          activeFilterCount={activeFilterCount}
          onOpenFilterModal={() => setIsFilterModalOpen(true)}
          onClearFilters={handleClearFilters}
          onRemoveSort={handleRemoveSort}
          onRemoveCondition={handleRemoveCondition}
          onRemovePrice={handleRemovePrice}
          onRemoveVerifiedOnly={handleRemoveVerifiedOnly}
        />

        {/* Filter Customization Bottom Sheet */}
        <FilterModal
          visible={isFilterModalOpen}
          initialFilters={filters}
          onClose={() => setIsFilterModalOpen(false)}
          onApply={(updated) => setFilters(updated)}
          onReset={handleClearFilters}
        />

        {/* Dynamic Results / Discovery View */}
        {renderContent()}
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 12,
    paddingTop: 10,
  },
});
