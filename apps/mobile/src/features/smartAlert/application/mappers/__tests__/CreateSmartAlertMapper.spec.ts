import { CreateSmartAlertMapper } from '../CreateSmartAlertMapper';
import { INITIAL_SMART_ALERT_FORM_STATE, type SmartAlertFormState } from '../../../domain/SmartAlertFormState';

describe('CreateSmartAlertMapper', () => {
  const selectedLocation = { locationId: 'a'.repeat(24) };
  it('correctly maps valid SmartAlertFormState to CreateSmartAlertPayload', () => {
    const state: SmartAlertFormState = {
      name: '  iPhone 13 Alert  ',
      keywords: '  iPhone 13  ',
      category: 'Mobile Phones',
      minPrice: '30000',
      maxPrice: '50000',
      location: 'Mumbai', selectedLocation,
      radiusKm: 25,
      frequency: 'instant',
    };

    const payload = CreateSmartAlertMapper.toPayload(state);

    expect(payload.name).toBe('iPhone 13 Alert');
    // Canonical `SmartAlertCreatePayload.criteria` is optional at the wire
    // level; this mapper always provides it (Phase 3a §5).
    expect(payload.criteria?.keywords).toBe('iPhone 13');
    expect(payload.criteria?.category).toBe('Mobile Phones');
    expect(payload.criteria?.minPrice).toBe(30000);
    expect(payload.criteria?.maxPrice).toBe(50000);
    expect(payload.criteria?.location).toBe('Mumbai');
    expect(payload.criteria?.locationId).toBe(selectedLocation.locationId);
    expect(() => CreateSmartAlertMapper.toPayload({ ...state, selectedLocation: undefined })).toThrow('location');
    expect(payload.radiusKm).toBe(25);
    expect(payload.frequency).toBe('instant');
  });

  it('keeps zero prices, omits blank prices and rejects an invalid radius', () => {
    const state = { ...INITIAL_SMART_ALERT_FORM_STATE, name: 'Free items', selectedLocation, minPrice: '0' };
    const payload = CreateSmartAlertMapper.toPayload(state);
    expect(payload.criteria?.minPrice).toBe(0);
    expect(payload.criteria?.maxPrice).toBeUndefined();
    expect(() => CreateSmartAlertMapper.toPayload({ ...state, maxPrice: '300oops' })).toThrow();
    expect(() => CreateSmartAlertMapper.toPayload({ ...state, radiusKm: 0 })).toThrow();
  });

  it('throws an error if maxPrice < minPrice', () => {
    const state: SmartAlertFormState = {
      name: 'Invalid Price Alert',
      keywords: 'TV',
      category: 'Electronics',
      minPrice: '50000',
      maxPrice: '30000',
      location: 'Mumbai', selectedLocation,
      radiusKm: 25,
      frequency: 'instant',
    };

    expect(() => CreateSmartAlertMapper.toPayload(state)).toThrow(
      'Maximum price must be greater than or equal to minimum price'
    );
  });

  it('does not silently drop dependent brand criteria when changing categories', () => {
    expect(() => CreateSmartAlertMapper.toUpdate({ ...INITIAL_SMART_ALERT_FORM_STATE, category: 'Cars' }, {
      id: 'existing', criteria: { category: 'Phones', brand: 'Acme' },
    })).toThrow('brand');
  });

  it('renames an alert without coordinates without changing its location, channels or schedule', () => {
    const state = { ...INITIAL_SMART_ALERT_FORM_STATE, name: 'Updated' };
    expect(CreateSmartAlertMapper.toUpdate(state, {
      id: 'existing', frequency: 'daily', notificationChannels: ['email'],
    })).toEqual({ name: 'Updated' });
  });
});
