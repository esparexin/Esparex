import { useCallback, useMemo } from 'react';
import { useSavedListings } from './useSavedListings';
import { useToggleSaveListing } from './useToggleSaveListing';
import { useAuth } from '../../../../providers/AuthProvider';
import { ListingCard } from '../components/ListingCard';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { Listing } from '../../domain/Listing';

export function useMarketplaceCards(pages: readonly (readonly Listing[])[] | undefined) {
  const { status: authStatus } = useAuth();

  const { data: savedListings } = useSavedListings(authStatus === 'authenticated');
  const toggleSaveMutation = useToggleSaveListing();

  const savedAdIdSet = useMemo(
    () => new Set((savedListings || []).map((s) => s.id)),
    [savedListings],
  );

  const handlePress = useCallback((id: string) => {
    navigate(ROUTES.MAIN_STACK, {
      screen: ROUTES.LISTING_DETAILS,
      params: { id },
    });
  }, []);

  const handleToggleSave = useCallback(
    (id: string) => {
      if (authStatus !== 'authenticated') {
        navigate(ROUTES.AUTH_STACK);
        return;
      }
      const isSaved = savedAdIdSet.has(id);
      toggleSaveMutation.mutate({ adId: id, isSaved });
    },
    [authStatus, savedAdIdSet, toggleSaveMutation],
  );

  const renderItem = useCallback(
    ({ item }: { item: Listing }) => (
      <ListingCard
        listing={item}
        onPress={handlePress}
        isSaved={savedAdIdSet.has(item.id)}
        onToggleSave={handleToggleSave}
      />
    ),
    [handlePress, savedAdIdSet, handleToggleSave],
  );

  const keyExtractor = useCallback((item: Listing) => item.id, []);

  const listings = useMemo(() => pages?.flat() ?? [], [pages]);
  return { renderItem, keyExtractor, listings };
}
