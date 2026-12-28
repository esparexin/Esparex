import React, { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AppState, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { Screen, Container, AppButton } from '@esparex/mobile-ui';
import { base } from '@esparex/design-tokens';
import { LISTING_STATUS } from '@esparex/contracts';
import { AccountHeader } from '../../../common/components/AccountHeader';
import { EmptyState } from '../../../common/components/EmptyState';
import { ErrorState } from '../../../common/components/ErrorState';
import { useAuth } from '../../../../providers/AuthProvider';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { useSavedListings } from '../hooks/useSavedListings';
import { useToggleSaveListing } from '../hooks/useToggleSaveListing';
import { ListingCard } from '../components/ListingCard';
import { Listing } from '../../domain/Listing';

interface SavedAdsScreenProps {
  onPressListing?: (listingId: string) => void;
  onExploreListings?: () => void;
  onBack?: () => void;
}

export function SavedAdsScreen({ onPressListing, onExploreListings, onBack }: SavedAdsScreenProps) {
  const { status: authStatus } = useAuth();
  const { data: listings, isError, isLoading, isRefetching, refetch } = useSavedListings(authStatus === 'authenticated');
  const toggleSaveMutation = useToggleSaveListing();

  useFocusEffect(useCallback(() => {
    if (authStatus !== 'authenticated') return;
    const refresh = () => void refetch({ cancelRefetch: false });
    refresh();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [authStatus, refetch]));

  const handleToggleFavorite = (adId: string) => {
    toggleSaveMutation.mutate({ adId, isSaved: true });
  };

  const renderItem = ({ item }: { item: Listing }) => (
    <ListingCard
      listing={item}
      navigationDisabled={isRefetching}
      expired={item.status === LISTING_STATUS.EXPIRED}
      onPress={(id) => onPressListing?.(id)}
      isSaved={true}
      onToggleSave={handleToggleFavorite}
    />
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <AccountHeader title="Saved Ads & Favorites" onBack={onBack} />
      <Container className="flex-1 bg-background p-4">
        {authStatus === 'anonymous' ? (
          <EmptyState
            icon="Heart"
            title="Sign in to view saved ads"
            description="Bookmark spare parts and listings to find them again quickly."
            action={(
              <AppButton
                label="Sign In / Register"
                onPress={() => navigate(ROUTES.AUTH_STACK)}
                className="mt-5"
                accessibilityLabel="Sign in to view saved ads"
              />
            )}
          />
        ) : authStatus !== 'authenticated' || isLoading ? (
          <ActivityIndicator size="large" color={base.brand[500]} className="mt-8" />
        ) : isError ? (
          <ErrorState title="Couldn’t load saved ads" onRetry={() => refetch()} />
        ) : (
          <FlatList
            numColumns={2}
            columnWrapperStyle={{ justifyContent: 'space-between' }}
            data={listings}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => refetch()} colors={[base.brand[500]]} tintColor={base.brand[500]} />}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={true}
            windowSize={5}
            maxToRenderPerBatch={5}
            initialNumToRender={5}
            ListEmptyComponent={
              <EmptyState
                icon="Heart"
                title="No Saved Ads Yet"
                description="Tap the heart on a listing to find it here later."
                action={onExploreListings && (
                  <AppButton label="Explore Marketplace" onPress={onExploreListings} className="mt-5" />
                )}
              />
            }
          />
        )}
      </Container>
    </Screen>
  );
}

