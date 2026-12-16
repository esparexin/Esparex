import { useState, useCallback, useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSearch } from '../hooks/useSearch';
import { useSavedListings } from '../hooks/useSavedListings';
import { useToggleSaveListing } from '../hooks/useToggleSaveListing';
import { useAuth } from '../../../../providers/AuthProvider';
import { ListingCard } from './ListingCard';
import { navigate } from '../../../../navigation/navigationRef';
import { ROUTES } from '../../../../navigation/routes';
import { Listing } from '../../domain/Listing';

export function useMarketplaceSearch() {

  const insets = useSafeAreaInsets();
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

  const { status: authStatus } = useAuth();

  const { data: savedListings } = useSavedListings(authStatus === 'authenticated');
  const toggleSaveMutation = useToggleSaveListing();

  const savedAdIdSet = useMemo(
    () => new Set((savedListings || []).map((s) => s.id)),
    [savedListings],
  );

  const {
    query, debouncedQuery, filters, activeFilterCount, hasSearchFilter,
    setFilters, handleQueryChange, handleSubmit, handleClear, handleClearFilters,
    handleSelectCategory, handleRemoveSort, handleRemoveCondition, handleRemovePrice,
    handleRemoveVerifiedOnly, data, isLoading, isError, refetch, fetchNextPage,
    hasNextPage, isFetchingNextPage,
  } = useSearch();

  const [recentSearches, setRecentSearches] = useState<string[]>([
    'iPhone Display',
    'MacBook Battery',
    'Charging IC',
  ]);

  const handleSearchSubmit = useCallback(() => {
    const trimmed = query.trim();
    if (trimmed) {
      setRecentSearches((prev) => [trimmed, ...prev.filter((item) => item !== trimmed)].slice(0, 6));
    }
    handleSubmit();
  }, [query, handleSubmit]);

  const handleSelectRecentOrTrending = useCallback(
    (term: string) => {
      handleQueryChange(term);
      setRecentSearches((prev) => [term, ...prev.filter((item) => item !== term)].slice(0, 6));
    },
    [handleQueryChange],
  );

  const handleRemoveRecentSearch = useCallback((term: string) => {
    setRecentSearches((prev) => prev.filter((item) => item !== term));
  }, []);

  const handleClearAllRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, []);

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

  const listings = data?.pages.flat() ?? [];

    return {
        insets, isFilterModalOpen, setIsFilterModalOpen, query, debouncedQuery, filters,
        activeFilterCount, hasSearchFilter, setFilters, handleQueryChange, handleClear,
        handleClearFilters, handleSelectCategory, handleRemoveSort, handleRemoveCondition,
        handleRemovePrice, handleRemoveVerifiedOnly, isLoading, isError, refetch, fetchNextPage,
        hasNextPage, isFetchingNextPage, recentSearches, handleSearchSubmit,
        handleSelectRecentOrTrending, handleRemoveRecentSearch, handleClearAllRecentSearches,
        renderItem, keyExtractor, listings,
    };
}
