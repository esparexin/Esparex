import { useState, useCallback } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSearch } from '../hooks/useSearch';
import { useMarketplaceCards } from '../hooks/useMarketplaceCards';

export function useMarketplaceSearch() {

  const insets = useSafeAreaInsets();
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);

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

  const { renderItem, keyExtractor, listings } = useMarketplaceCards(data?.pages);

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
