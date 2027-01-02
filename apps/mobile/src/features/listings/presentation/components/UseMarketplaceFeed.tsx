import { scheduleSearch } from "@esparex/shared";
import { useState, useCallback, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListingQueryParams, LocationMeta } from '@esparex/contracts';
import { useListings } from '../hooks/useListings';
import { useMarketplaceCards } from '../hooks/useMarketplaceCards';

export function useMarketplaceFeed() {

  const insets = useSafeAreaInsets();
  const [filters, setFilters] = useState<ListingQueryParams>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [selectedLocationDisplay, setSelectedLocationDisplay] = useState('All India');

  const term = searchQuery.trim() || undefined;
  useEffect(() => {
    if (filters.search === term) return;
    return scheduleSearch(() => {
      setFilters(prev => ({ ...prev, search: term, page: 1 }));
    }, 400);
  }, [term, filters.search]);

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useListings(filters);

  const handleSelectCategory = useCallback((categoryId?: string) => {
    setFilters((prev) => ({
      ...prev,
      categoryId,
      page: 1,
    }));
  }, []);

  const handleSelectLocation = useCallback((location: LocationMeta | null) => {
    if (location) {
      const locId = location.locationId || (location as { _id?: string })._id || location.name;
      setFilters((prev) => ({
        ...prev,
        locationId: locId,
        page: 1,
      }));
      setSelectedLocationDisplay(location.display || location.city || location.name || 'Selected Location');
    } else {
      setFilters((prev) => ({
        ...prev,
        locationId: undefined,
        page: 1,
      }));
      setSelectedLocationDisplay('All India');
    }
  }, []);

  const { renderItem, keyExtractor, listings } = useMarketplaceCards(data?.pages);

    return {
        insets, filters, searchQuery, setSearchQuery, isLocationModalOpen, setIsLocationModalOpen,
        selectedLocationDisplay, isLoading, isError, refetch, fetchNextPage, hasNextPage,
        isFetchingNextPage, handleSelectCategory, handleSelectLocation, renderItem, keyExtractor,
        listings,
    };
}
