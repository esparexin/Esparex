import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SmartAlertsScreen } from '../../screens/SmartAlertsScreen';
import { CreateSmartAlertModal } from '../CreateSmartAlertModal';
import type { LocationMeta } from '@esparex/contracts';
import { services } from '../../../../../bootstrap';

jest.mock('../../../../../providers/AuthProvider', () => ({ useAuth: () => ({ status: 'authenticated' }) }));

jest.mock('../../../../../bootstrap', () => ({
  services: {
    smartAlertService: {
      getSmartAlerts: jest.fn(),
      updateSmartAlert: jest.fn(),
      createSmartAlert: jest.fn(),
    },
    locationService: { searchLocations: jest.fn() },
  },
}));

const alerts = jest.mocked(services.smartAlertService);
const coordinates: LocationMeta['coordinates'] = { type: 'Point', coordinates: [72.88, 19.07] };

jest.mock('lucide-react-native', () => {
  const { View } = require('react-native');
  return new Proxy(
    {},
    {
      get: () => View,
    }
  );
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('CreateSmartAlertModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, 'alert');
  });

  it('renders modal sheet with title and input fields', () => {
    const onClose = jest.fn();
    const { getByText, getByPlaceholderText } = render(
      <CreateSmartAlertModal visible={true} onClose={onClose} />,
      { wrapper: createWrapper() }
    );

    expect(getByText('Create Smart Alert')).toBeTruthy();
    expect(getByPlaceholderText('e.g. iPhone 13 in Mumbai')).toBeTruthy();
    expect(getByPlaceholderText('e.g. OLED TV, Royal Enfield')).toBeTruthy();
    expect(getByPlaceholderText('e.g. Mobile Phones, Electronics')).toBeTruthy();
    expect(getByPlaceholderText('Min')).toBeTruthy();
    expect(getByPlaceholderText('Max')).toBeTruthy();
    expect(getByText('Select Location')).toBeTruthy();
  });

  it('validates that at least one field is filled', () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const onClose = jest.fn();

    const { getByText } = render(
      <CreateSmartAlertModal visible={true} onClose={onClose} />,
      { wrapper: createWrapper() }
    );

    fireEvent.press(getByText('Save Smart Alert'));

    expect(alertSpy).toHaveBeenCalledWith(
      'Validation Error',
      'Please specify an alert name, search keyword, or category.'
    );
  });

  it('validates price range when maxPrice < minPrice', () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const onClose = jest.fn();

    const { getByText, getByPlaceholderText } = render(
      <CreateSmartAlertModal visible={true} onClose={onClose} />,
      { wrapper: createWrapper() }
    );

    fireEvent.changeText(getByPlaceholderText('e.g. iPhone 13 in Mumbai'), 'iPhone Alert');
    fireEvent.changeText(getByPlaceholderText('Min'), '1000');
    fireEvent.changeText(getByPlaceholderText('Max'), '500');

    fireEvent.press(getByText('Save Smart Alert'));

    expect(alertSpy).toHaveBeenCalledWith(
      'Validation Error',
      'Maximum price must be greater than or equal to minimum price.'
    );
  });

  it('submits successfully and calls onClose on success', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert');
    const onClose = jest.fn();
    alerts.createSmartAlert.mockResolvedValue({ id: 'alert-1', name: 'iPhone 13' });
    jest.mocked(services.locationService.searchLocations).mockResolvedValue([
      { display: 'Mumbai', coordinates },
    ]);
    const view = render(<CreateSmartAlertModal visible onClose={onClose} />, { wrapper: createWrapper() });
    fireEvent.changeText(view.getByLabelText('Alert label input'), 'iPhone 13');
    fireEvent.press(view.getByText('Save Smart Alert'));
    expect(alerts.createSmartAlert).not.toHaveBeenCalled();
    fireEvent.press(view.getByText('Select Location'));
    fireEvent.changeText(view.getByLabelText('Location search input'), 'Mumbai');
    fireEvent.press(await view.findByLabelText('Select location Mumbai'));
    fireEvent.press(view.getByText('Save Smart Alert'));
    await waitFor(() => {
      expect(alerts.createSmartAlert).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'iPhone 13', coordinates }));
      expect(alertSpy).toHaveBeenCalledWith(
        'Smart Alert Created',
        'You will receive instant push notifications when matching ads are posted.'
      );
      expect(onClose).toHaveBeenCalled();
    });
  });

  it.each([0, 50000])('preserves a minimum price of %i when editing', minPrice => {
    const onClose = jest.fn();
    const initialAlert = {
      id: 'alert-existing',
      name: 'MacBook M2',
      criteria: {
        keywords: 'macbook m2',
        category: 'Laptops',
        minPrice,
        maxPrice: 80000,
        location: 'Bengaluru',
      },
      radiusKm: 25,
      frequency: 'instant' as const,
      createdAt: '2025-01-01',
    };

    const { getByText, getByDisplayValue } = render(
      <CreateSmartAlertModal
        visible={true}
        onClose={onClose}
        initialAlert={initialAlert}
      />,
      { wrapper: createWrapper() }
    );

    expect(getByText('Edit Smart Alert')).toBeTruthy();
    expect(getByDisplayValue('MacBook M2')).toBeTruthy();
    expect(getByDisplayValue('macbook m2')).toBeTruthy();
    expect(getByDisplayValue('Laptops')).toBeTruthy();
    expect(getByDisplayValue(String(minPrice))).toBeTruthy();
    expect(getByDisplayValue('80000')).toBeTruthy();
    expect(getByText('Bengaluru')).toBeTruthy();
  });

  it('retries a failed edit only by PATCH and preserves hidden criteria and zero', async () => {
    const initialAlert = {
      id: 'a'.repeat(24), name: 'Used phones', frequency: 'daily' as const, coordinates,
      criteria: { brand: 'Acme', condition: 'used', location: 'Mumbai', minPrice: 0 },
    };
    const updated = { ...initialAlert, criteria: { ...initialAlert.criteria, maxPrice: 500 } };
    alerts.getSmartAlerts.mockResolvedValueOnce([initialAlert])
      .mockResolvedValue([updated]);
    alerts.updateSmartAlert.mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(updated);
    const view = render(<SmartAlertsScreen />, { wrapper: createWrapper() });
    fireEvent.press(await view.findByLabelText('Edit smart alert Used phones'));
    fireEvent.changeText(view.getByPlaceholderText('Max'), '500');
    const save = view.getByText('Save Smart Alert');
    fireEvent.press(save);
    fireEvent.press(save);
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith('Update Failed', 'Offline'));
    expect(view.getByDisplayValue('500')).toBeTruthy();
    expect(alerts.updateSmartAlert).toHaveBeenCalledTimes(1);
    fireEvent.press(view.getByText('Save Smart Alert'));
    await waitFor(() => expect(view.queryByText('Edit Smart Alert')).toBeNull());
    await waitFor(() => expect(alerts.getSmartAlerts).toHaveBeenCalledTimes(2));
    expect(alerts.updateSmartAlert).toHaveBeenCalledTimes(2);
    expect(alerts.updateSmartAlert).toHaveBeenCalledWith(initialAlert.id, {
      name: initialAlert.name, criteria: { ...initialAlert.criteria, maxPrice: 500 }, coordinates,
    });
    expect(alerts.createSmartAlert).not.toHaveBeenCalled();
  });
});
