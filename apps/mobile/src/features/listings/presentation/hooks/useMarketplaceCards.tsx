import { useCallback, useMemo } from 'react';
import { useFavoriteControl } from './useFavoriteControl';
import { useAuth } from '../../../../providers/AuthProvider';
import { ListingCard } from '../components/ListingCard';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { Listing } from '../../domain/Listing';

export function useMarketplaceCards(pages: readonly (readonly Listing[])[] | undefined) {
  const { status: authStatus } = useAuth();

  const { ids, toggleSave, saveStatus } = useFavoriteControl(authStatus === 'authenticated');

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
      const isSaved = ids.has(id);
      toggleSave({ adId: id, isSaved });
    },
    [authStatus, ids, toggleSave],
  );

  const renderItem = useCallback(
    ({ item }: { item: Listing }) => (
      <ListingCard
        listing={item}
        onPress={handlePress}
        isSaved={ids.has(item.id)}
        saveStatus={saveStatus}
        onToggleSave={handleToggleSave}
      />
    ),
    [handlePress, ids, saveStatus, handleToggleSave],
  );

  const keyExtractor = useCallback((item: Listing) => item.id, []);

  const listings = useMemo(() => pages?.flat() ?? [], [pages]);
  return { renderItem, keyExtractor, listings };
}
