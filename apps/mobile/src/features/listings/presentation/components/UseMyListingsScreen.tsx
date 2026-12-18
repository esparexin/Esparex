import { useState, useCallback } from 'react';
import { useAuth } from '../../../../providers/AuthProvider';
import { useMyListings } from '../hooks/useMyListings';
import { ListingCard } from './ListingCard';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { Listing } from '../../domain/Listing';

export const STATUS_TABS = [
  { label: 'All', value: undefined },
  { label: 'Live', value: 'live' },
  { label: 'Pending', value: 'pending' },
  { label: 'Sold', value: 'sold' },
  { label: 'Expired', value: 'expired' },
  { label: 'Draft', value: 'draft' },
];

interface MyListingsScreenProps {
  onBack?: () => void;
}

export function useMyListingsScreen({ onBack }: MyListingsScreenProps = {}) {

  const { status: authStatus } = useAuth();
  const [selectedStatus, setSelectedStatus] = useState<string | undefined>(undefined);

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMyListings(selectedStatus ? { status: selectedStatus } : undefined);

  const handlePress = useCallback((id: string) => {
    navigate(ROUTES.MAIN_STACK, {
      screen: ROUTES.LISTING_DETAILS,
      params: { id },
    });
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Listing }) => <ListingCard listing={item} onPress={handlePress} />,
    [handlePress]
  );

  const keyExtractor = useCallback((item: Listing) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<Listing> | null | undefined, index: number) => ({
      length: 300,
      offset: 300 * index,
      index,
    }),
    []
  );

    return {
        onBack, authStatus, selectedStatus, setSelectedStatus, data, isLoading, isError, refetch,
        fetchNextPage, hasNextPage, isFetchingNextPage, renderItem, keyExtractor, getItemLayout,
    };
}
