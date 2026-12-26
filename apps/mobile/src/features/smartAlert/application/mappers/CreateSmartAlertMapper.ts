import {
  SmartAlertCreateSchema, SmartAlertUpdateSchema,
  type SmartAlertCreatePayload, type SmartAlertRecord, type SmartAlertUpdatePayload,
} from '@esparex/contracts';
import { sanitizeMongoObjectId, toCanonicalGeoPoint } from '@esparex/shared';
import { INITIAL_SMART_ALERT_FORM_STATE, type SmartAlertFormState } from '../../domain/SmartAlertFormState';

export function alertPriceRange(state: SmartAlertFormState) {
  const minPrice = state.minPrice.trim() ? Number(state.minPrice) : undefined;
  const maxPrice = state.maxPrice.trim() ? Number(state.maxPrice) : undefined;
  const error = minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice
    ? 'Maximum price must be greater than or equal to minimum price.' : undefined;
  return { minPrice, maxPrice, error };
}

function alertFields(state: SmartAlertFormState, original?: SmartAlertRecord) {
  const stored = original?.criteria;
  const location = state.selectedLocation;
  const coordinates = toCanonicalGeoPoint(location ? location.coordinates : original?.coordinates ?? stored?.coordinates);
  const category = state.category.trim() || undefined;
  if (stored && category !== stored.category && (stored.brand || stored.model || stored.brandId || stored.modelId)) {
    throw new Error('Change the category and its brand or model together on the web.');
  }
  const { minPrice, maxPrice, error } = alertPriceRange(state);
  if (error) throw new Error(error);
  const locationId = sanitizeMongoObjectId(location ? location.locationId : stored?.locationId);
  const unchanged = original && !location && category === stored?.category &&
    (state.keywords.trim() || undefined) === stored?.keywords &&
    minPrice === stored?.minPrice && maxPrice === stored?.maxPrice;
  if (!unchanged && !coordinates && !locationId) throw new Error('Please select a location.');
  const name = state.name.trim() || state.keywords.trim() || category;
  if (unchanged) return { name };
  return {
    name,
    coordinates,
    criteria: {
      ...stored,
      keywords: state.keywords.trim() || undefined,
      category,
      categoryId: category === stored?.category ? stored?.categoryId : undefined,
      minPrice, maxPrice,
      location: state.location.trim() || undefined,
      locationId,
      state: location ? location.state : stored?.state,
      coordinates: location ? undefined : stored?.coordinates,
    },
  };
}

export class CreateSmartAlertMapper {
  static toPayload(state: SmartAlertFormState): SmartAlertCreatePayload {
    const fields = alertFields(state);
    return SmartAlertCreateSchema.parse({
      ...fields,
      radiusKm: state.radiusKm ?? INITIAL_SMART_ALERT_FORM_STATE.radiusKm,
      frequency: state.frequency,
      notificationChannels: ['push'],
    });
  }

  static toUpdate(state: SmartAlertFormState, original: SmartAlertRecord): SmartAlertUpdatePayload {
    return SmartAlertUpdateSchema.parse(alertFields(state, original));
  }
}
