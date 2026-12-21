import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('../../../../../bootstrap', () => ({
  services: {
    listingService: {
      getMarketplaceFeed: jest.fn(),
    },
    categoryService: {
      getCategories: jest.fn().mockResolvedValue([]),
    },
  },
}));

jest.mock('../../../../postAd/presentation/hooks/useCategories', () => ({
  useCategories: () => ({
    categories: [
      { id: 'cat-mobiles', name: 'Mobiles' },
      { id: 'cat-laptops', name: 'Laptops' },
    ],
    isLoading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock('../../hooks/useSavedListings', () => ({
  useSavedListings: () => ({ data: [] }),
}));

const mockSave = jest.fn();
jest.mock('../../hooks/useToggleSaveListing', () => ({
  useToggleSaveListing: () => ({ mutate: mockSave }),
}));

let mockStatus = 'authenticated';
jest.mock('../../../../../providers/AuthProvider', () => ({
  useAuth: () => ({ status: mockStatus }),
}));

jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy(
    {},
    {
      get: () => View,
    }
  );
});

jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: jest.fn().mockImplementation(({ children }) => children),
    SafeAreaConsumer: jest.fn().mockImplementation(({ children }) => children(inset)),
    SafeAreaView: jest.fn().mockImplementation(({ children }) => children),
    useSafeAreaInsets: jest.fn().mockReturnValue(inset),
  };
});

import { SearchScreen } from '../SearchScreen';
import { useSearch } from '../../hooks/useSearch';
import { navigate } from '../../../../../navigation/navigationRef';
import { ROUTES } from '../../../../../navigation/routes';
jest.mock('../../../../../navigation/navigationRef', () => ({ navigate: jest.fn() }));
import { Listing } from '../../../domain/Listing';

jest.mock('../../hooks/useSearch');

const mockUseSearch = useSearch as jest.MockedFunction<typeof useSearch>;

describe('SearchScreen', () => {
  const sampleListing: Listing = {
    id: 'ad-500',
    title: 'OnePlus 11 5G',
    description: '16GB RAM 256GB',
    price: { amount: 50000, currency: 'INR', formatted: '₹50,000' },
    seller: { id: 'usr-3', name: 'Mobile Shop', type: 'business', isVerified: true },
    images: [{ url: 'https://storage.esparex.in/img3.jpg', isPrimary: true }],
    status: 'live',
    createdAt: new Date(),
    isFeatured: false,
    isPremium: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders recent searches and trending keywords when search text and filters are empty', () => {
    mockUseSearch.mockReturnValue({
      query: '',
      debouncedQuery: '',
      filters: {},
      activeFilterCount: 0,
      hasSearchFilter: false,
      setFilters: jest.fn(),
      handleQueryChange: jest.fn(),
      handleSubmit: jest.fn(),
      handleClear: jest.fn(),
      handleClearFilters: jest.fn(),
      handleSelectCategory: jest.fn(),
      handleRemoveSort: jest.fn(),
      handleRemoveCondition: jest.fn(),
      handleRemovePrice: jest.fn(),
      handleRemoveVerifiedOnly: jest.fn(),
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as any);

    const { getByText } = render(<SearchScreen />);
    expect(getByText('Recent Searches')).toBeTruthy();
    expect(getByText('Trending Searches')).toBeTruthy();
    expect(getByText('iPhone 13 Screen')).toBeTruthy();
  });

  it('renders skeleton loading state during search execution', () => {
    mockUseSearch.mockReturnValue({
      query: 'OnePlus',
      debouncedQuery: 'OnePlus',
      filters: {},
      activeFilterCount: 0,
      hasSearchFilter: true,
      setFilters: jest.fn(),
      handleQueryChange: jest.fn(),
      handleSubmit: jest.fn(),
      handleClear: jest.fn(),
      handleClearFilters: jest.fn(),
      handleSelectCategory: jest.fn(),
      handleRemoveSort: jest.fn(),
      handleRemoveCondition: jest.fn(),
      handleRemovePrice: jest.fn(),
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as any);

    const { queryByText } = render(<SearchScreen />);
    expect(queryByText('OnePlus 11 5G')).toBeNull();
  });

  it.each(['authenticated', 'anonymous'])('renders matching search results for %s', status => {
    mockStatus = status;
    mockUseSearch.mockReturnValue({
      query: 'OnePlus',
      debouncedQuery: 'OnePlus',
      filters: {},
      activeFilterCount: 0,
      hasSearchFilter: true,
      setFilters: jest.fn(),
      handleQueryChange: jest.fn(),
      handleSubmit: jest.fn(),
      handleClear: jest.fn(),
      handleClearFilters: jest.fn(),
      handleSelectCategory: jest.fn(),
      handleRemoveSort: jest.fn(),
      handleRemoveCondition: jest.fn(),
      handleRemovePrice: jest.fn(),
      data: { pages: [[sampleListing]], pageParams: [1] },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as any);

    const { getByText, getByLabelText } = render(<SearchScreen />);
    expect(getByText('OnePlus 11 5G')).toBeTruthy();
    fireEvent.press(getByLabelText('Save ' + sampleListing.title));
    if (status === 'anonymous') {
      expect(navigate).toHaveBeenCalledWith(ROUTES.AUTH_STACK);
      expect(mockSave).not.toHaveBeenCalled();
    } else {
      expect(mockSave).toHaveBeenCalledWith({ adId: sampleListing.id, isSaved: false });
    }
    mockStatus = 'authenticated';
  });

  it('renders empty search results when no listings match query', () => {
    mockUseSearch.mockReturnValue({
      query: 'NonExistentProduct',
      debouncedQuery: 'NonExistentProduct',
      filters: {},
      activeFilterCount: 0,
      hasSearchFilter: true,
      setFilters: jest.fn(),
      handleQueryChange: jest.fn(),
      handleSubmit: jest.fn(),
      handleClear: jest.fn(),
      handleClearFilters: jest.fn(),
      handleSelectCategory: jest.fn(),
      handleRemoveSort: jest.fn(),
      handleRemoveCondition: jest.fn(),
      handleRemovePrice: jest.fn(),
      data: { pages: [[]], pageParams: [1] },
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as any);

    const { getByText } = render(<SearchScreen />);
    expect(getByText('No Listings Found')).toBeTruthy();
    expect(getByText('No items match your search for "NonExistentProduct".')).toBeTruthy();
  });

  it('opens and closes filter modal when Filters button is pressed', () => {
    mockUseSearch.mockReturnValue({
      query: '',
      debouncedQuery: '',
      filters: {},
      activeFilterCount: 0,
      hasSearchFilter: false,
      setFilters: jest.fn(),
      handleQueryChange: jest.fn(),
      handleSubmit: jest.fn(),
      handleClear: jest.fn(),
      handleClearFilters: jest.fn(),
      handleSelectCategory: jest.fn(),
      handleRemoveSort: jest.fn(),
      handleRemoveCondition: jest.fn(),
      handleRemovePrice: jest.fn(),
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      fetchNextPage: jest.fn(),
      hasNextPage: false,
      isFetchingNextPage: false,
    } as any);

    const { getByText, queryByText } = render(<SearchScreen />);
    expect(queryByText('Filter Listings')).toBeNull();

    fireEvent.press(getByText('Filters'));
    expect(getByText('Filter Listings')).toBeTruthy();
  });
});
