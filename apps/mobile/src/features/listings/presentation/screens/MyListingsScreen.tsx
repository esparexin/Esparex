import { FlatList, RefreshControl, View, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Screen, Container, AppText, AppIcon } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { ListingSkeleton } from '../components/ListingSkeleton';
import { EmptyState } from '../../../common/components/EmptyState';
import { ErrorState } from '../../../common/components/ErrorState';
import { useMyListingsScreen, STATUS_TABS } from '../components/UseMyListingsScreen';
import { renderListingsSignIn } from '../components/RenderListingsSignIn';

export const MyListingsScreen = (...args: Parameters<typeof useMyListingsScreen>) => {
    const myListingsScreenState = useMyListingsScreen(...args);
    const {
        onBack, authStatus, selectedStatus, setSelectedStatus, data, isLoading, isError, refetch,
        fetchNextPage, hasNextPage, isFetchingNextPage, renderItem, keyExtractor, getItemLayout,
    } = myListingsScreenState;

  if (authStatus === 'anonymous') {
    return (
      renderListingsSignIn(myListingsScreenState)
    );
  }

  if (isError) {
    return (
      <Screen>
        <ErrorState onRetry={refetch} />
      </Screen>
    );
  }

  const listings = data?.pages.flat() || [];

  return (
    <Screen edges={['top', 'left', 'right']}>
      {/* Top Header */}
      <View className="flex-row items-center px-4 py-3 bg-card border-b border-border">
        {onBack && (
          <TouchableOpacity
            onPress={onBack}
            accessibilityLabel="Back to profile"
            accessibilityRole="button"
            className="mr-3 p-1"
          >
            <AppIcon name="ArrowLeft" size={20} color={base.brand[500]} />
          </TouchableOpacity>
        )}
        <AppText variant="h3" className="font-bold text-foreground">
          My Ads & Listings
        </AppText>
      </View>

      <Container padded={false} className="flex-1">
        {/* Status Filter Tabs */}
        <View className="py-2 px-4 bg-card border-b border-border">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsContent}>
            {STATUS_TABS.map((tab) => (
              <TouchableOpacity
                key={tab.label}
                onPress={() => setSelectedStatus(tab.value)}
                className={`px-4 py-2 rounded-full border ${
                  selectedStatus === tab.value
                    ? 'bg-brand-600 border-brand-600'
                    : 'bg-muted border-border'
                }`}
              >
                <AppText
                  variant="caption"
                  className={`font-semibold ${
                    selectedStatus === tab.value
                      ? 'text-white'
                      : 'text-foreground-secondary'
                  }`}
                >
                  {tab.label}
                </AppText>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {isLoading && listings.length === 0 ? (
          <View className="px-4 py-2">
            {[1, 2, 3].map((key) => (
              <ListingSkeleton key={key} />
            ))}
          </View>
        ) : (
          <FlatList
            data={listings}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
            getItemLayout={getItemLayout}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={true}
            windowSize={5}
            maxToRenderPerBatch={5}
            initialNumToRender={5}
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
                  selectedStatus
                    ? `You have no ${selectedStatus} listings.`
                    : "You haven't created any ads yet."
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
      </Container>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabsContent: { gap: 8 },
  listContent: { padding: 16, paddingBottom: 100 },
});
