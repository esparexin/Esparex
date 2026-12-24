import React from 'react';
import { act, render, fireEvent, waitFor } from '@testing-library/react-native';
import { PostAdScreen } from '../PostAdScreen';
import { PostAdProvider } from '../../PostAdProvider';
import { Alert } from 'react-native';
import { CatalogDependentsService as catalog } from '../../application/CatalogDependentsService';

jest.mock('../../../../bootstrap', () => ({
  services: {
    categoryService: {
      getCategories: jest.fn().mockResolvedValue([
        { id: 'cat-1', name: 'Laptops', hasScreenSizes: true, icon: 'Laptop' },
        { id: 'cat-2', name: 'Smartphones', icon: 'Smartphone' },
      ]),
    },
    locationService: {
      searchLocations: jest.fn().mockResolvedValue([]),
      detectLocation: jest.fn().mockResolvedValue({
        locationId: 'loc-1',
        city: 'Bengaluru',
        state: 'Karnataka',
        display: 'Indiranagar, Bengaluru',
        coordinates: [77.5946, 12.9716],
      }),
    },
    imagePicker: {
      pick: jest.fn().mockResolvedValue({
        success: true,
        images: [{ uri: 'file:///photo1.jpg', mimeType: 'image/jpeg', name: 'photo1.jpg' }],
      }),
    },
    postAdService: {
      submit: jest.fn().mockResolvedValue({ success: true, listingId: 'ad-created-1' }),
    },
  },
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

jest.mock('../../../../providers/AuthProvider', () => ({
  useAuth: () => ({ status: 'authenticated', user: { id: 'usr-1' } }),
}));

describe('PostAdScreen (3-Step Wizard)', () => {
  it('retries sizes, scopes models, and confirms dependent changes before clearing selections', async () => {
    jest.spyOn(catalog, 'getBrands').mockResolvedValue([{ id: 'brand', name: 'Acme' }]);
    jest.spyOn(catalog, 'getModels').mockResolvedValue([{ id: 'model', name: 'Air' }]);
    jest.spyOn(catalog, 'getSpareParts').mockResolvedValue([]);
    jest.spyOn(catalog, 'getScreenSizes').mockRejectedValueOnce(new Error('offline')).mockResolvedValue(['14']);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const screen = render(<PostAdProvider><PostAdScreen /></PostAdProvider>);
    fireEvent.press(await screen.findByText('Laptops'));
    fireEvent.press(await screen.findByText('Retry loading device options'));
    const size = await screen.findByText('14');
    expect(screen.getByLabelText('Go to next step').props.accessibilityState.disabled).toBe(true);
    fireEvent.press(size);
    fireEvent.press(screen.getByText('Acme'));
    fireEvent.press(await screen.findByText('Air'));
    expect(catalog.getModels).toHaveBeenCalledWith('brand', 'cat-1');
    expect(screen.getByLabelText('Go to next step').props.accessibilityState.disabled).toBe(false);
    fireEvent.press(screen.getByText('Smartphones'));
    expect(screen.getByText('14')).toBeTruthy();
    expect(alert).toHaveBeenCalledTimes(1);
    act(() => alert.mock.calls[0][2]?.[1].onPress?.());
    await waitFor(() => expect(screen.queryByText('14')).toBeNull());
    expect(screen.queryByText('Air')).toBeNull();
    expect(catalog.getScreenSizes).toHaveBeenCalledTimes(2);
  });

  afterEach(() => { jest.restoreAllMocks(); });

  it('renders Step 1 (Category selection) initially', async () => {
    const { getByText, findByText } = render(
      <PostAdProvider>
        <PostAdScreen />
      </PostAdProvider>
    );

    expect(await findByText('Select Category')).toBeTruthy();
    expect(getByText('Laptops')).toBeTruthy();
    expect(getByText('Smartphones')).toBeTruthy();
  });
});
