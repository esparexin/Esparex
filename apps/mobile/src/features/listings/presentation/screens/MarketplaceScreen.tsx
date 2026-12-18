import { FlatList, RefreshControl, View } from 'react-native';
import { Screen, Container } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { ListingSkeleton } from '../components/ListingSkeleton';
import { MarketplaceHeader } from '../components/MarketplaceHeader';
import { SearchBar } from '../components/SearchBar';
import { CategoryChips } from '../components/CategoryChips';
import { LocationSelectorModal } from '../components/LocationSelectorModal';
import { EmptyState } from '../../../common/components/EmptyState';
import { ErrorState } from '../../../common/components/ErrorState';
import { useMarketplaceFeed } from '../components/UseMarketplaceFeed';

export const MarketplaceScreen = () => {
    const marketplaceFeedState = useMarketplaceFeed();
    const {
        insets, filters, searchQuery, setSearchQuery, isLocationModalOpen, setIsLocationModalOpen,
        selectedLocationDisplay, isLoading, isError, refetch, fetchNextPage, hasNextPage,
        isFetchingNextPage, handleSelectCategory, handleSelectLocation, renderItem, keyExtractor,
        listings,
    } = marketplaceFeedState;

  if (isError) {
    return (
      <Screen>
        <ErrorState onRetry={refetch} />
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'left', 'right']}>
      <Container padded={false} className="flex-1">
        {/* Brand & Location Header */}
        <MarketplaceHeader
          selectedLocationDisplay={selectedLocationDisplay}
          onOpenLocationModal={() => setIsLocationModalOpen(true)}
        />

        {/* Quick Search Bar */}
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmit={() => {}}
          onClear={() => setSearchQuery('')}
          placeholder="Search spare parts, laptops, phones…"
        />

        {/* Horizontal Category Quick Filter */}
        <CategoryChips
          selectedCategoryId={filters.categoryId}
          onSelectCategory={handleSelectCategory}
        />

        {/* Listings Feed */}
        {isLoading && listings.length === 0 ? (
          <View className="px-3 py-2 flex-row flex-wrap justify-between">
            {[1, 2, 3, 4].map((key) => (
              <View key={key} className="w-[48%]">
                <ListingSkeleton />
              </View>
            ))}
          </View>
        ) : (
          <FlatList
            data={listings}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between', gap: 10 }}
            contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 10, paddingBottom: insets.bottom + 64 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            removeClippedSubviews={true}
            windowSize={5}
            maxToRenderPerBatch={6}
            initialNumToRender={6}
            onEndReached={() => {
              if (hasNextPage && !isFetchingNextPage) {
                fetchNextPage();
              }
            }}
            onEndReachedThreshold={0.5}
            ListEmptyComponent={
              <EmptyState
                title="No Listings Found"
                description={
                  searchQuery.length > 0 || filters.categoryId || filters.locationId
                    ? 'No listings match your search or location. Try selecting another category or location.'
                    : 'Check back later for new items.'
                }
                icon="Search"
              />
            }
            refreshControl={
              <RefreshControl
                refreshing={isLoading && listings.length > 0}
                onRefresh={refetch}
                tintColor={base.brand[500]}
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
        )}

        <LocationSelectorModal
          visible={isLocationModalOpen}
          onClose={() => setIsLocationModalOpen(false)}
          onSelectLocation={handleSelectLocation}
          selectedLocationId={filters.locationId}
        />
      </Container>
    </Screen>
  );
}
