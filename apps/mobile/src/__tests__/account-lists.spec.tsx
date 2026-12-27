import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SavedAdsScreen } from '../features/listings/presentation/screens/SavedAdsScreen';
import { TransactionHistoryScreen } from '../features/payment/presentation/screens/TransactionHistoryScreen';
import { services } from '../bootstrap';
import { navigate } from '../navigation/navigationRef';
import { ROUTES } from '../navigation/routes';

let mockStatus = 'anonymous';
jest.mock('../providers/AuthProvider', () => ({ useAuth: () => ({ status: mockStatus }) }));
jest.mock('../navigation/navigationRef', () => ({ navigate: jest.fn() }));
jest.mock('../bootstrap', () => ({
  services: {
    listingService: { getSavedListings: jest.fn() },
    paymentService: { getTransactionHistory: jest.fn() },
  },
}));
jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy({}, { get: () => View });
});

describe.each([
  { Screen: SavedAdsScreen, read: services.listingService.getSavedListings, empty: 'No Saved Ads Yet' },
  { Screen: TransactionHistoryScreen, read: services.paymentService.getTransactionHistory, empty: 'No purchases yet' },
])('Account lists / $empty', ({ Screen, read, empty }) => {
  function openList() {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={client}>
        <Screen />
      </QueryClientProvider>
    );
  }

  it('offers sign-in without requesting private data', () => {
    mockStatus = 'anonymous';
    const screen = openList();
    fireEvent.press(screen.getByLabelText(/^Sign in to view/));
    expect(navigate).toHaveBeenCalledWith(ROUTES.AUTH_STACK);
    expect(read).not.toHaveBeenCalled();
  });

  it('shows an empty state only after a successful retry', async () => {
    mockStatus = 'authenticated';
    jest.mocked(read).mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce([]);
    const screen = openList();
    const retry = await screen.findByText('Try Again');
    expect(screen.queryByText(empty)).toBeNull();
    fireEvent.press(retry);
    expect(await screen.findByText(empty)).toBeTruthy();
    expect(read).toHaveBeenCalledTimes(2);
  });
});
