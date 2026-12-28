import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ListingMapper } from '../features/listings/infrastructure/mappers/ListingMapper';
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
    listingService: { getSavedListings: jest.fn(), toggleSaveListing: jest.fn() },
    paymentService: { getTransactionHistory: jest.fn() },
  },
}));
jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy({}, { get: () => View });
});

beforeEach(() => {
  jest.mocked(services.listingService.getSavedListings).mockReset();
});

it('disables expired saved listings independently of Unsave and follows refreshed status', async () => {
  mockStatus = 'authenticated';
  const client = new QueryClient();
  const open = jest.fn();
  const read = jest.mocked(services.listingService.getSavedListings);
  const part = ListingMapper.mapAdToListing({ id: 'part', title: 'Charging board', status: 'expired' });
  const live = { ...part, status: 'live' };
  read.mockResolvedValueOnce([part]).mockResolvedValueOnce([live]).mockResolvedValueOnce([part]).mockResolvedValueOnce([]);
  const screen = render(
    <QueryClientProvider client={client}>
      <SavedAdsScreen onPressListing={open} />
    </QueryClientProvider>
  );
  await screen.findByText('Expired');
  const card = () => screen.getByRole('button', { name: /^Charging board/ });
  expect(card().props.accessibilityState.disabled).toBe(true);
  fireEvent.press(card());
  expect(open).not.toHaveBeenCalled();
  await client.invalidateQueries();
  await waitFor(() => expect(card().props.accessibilityState.disabled).toBe(false));
  fireEvent.press(card());
  expect(open).toHaveBeenCalledWith(part.id);
  await client.invalidateQueries();
  await screen.findByText('Expired');
  fireEvent.press(screen.getByLabelText('Remove Charging board from saved'));
  await screen.findByText('No Saved Ads Yet');
  expect(services.listingService.toggleSaveListing).toHaveBeenCalledWith(part.id, true);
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
