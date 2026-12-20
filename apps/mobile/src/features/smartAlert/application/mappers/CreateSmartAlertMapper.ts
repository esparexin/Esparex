import { SmartAlertCreateSchema, type SmartAlertCreatePayload } from '@esparex/contracts';
import { INITIAL_SMART_ALERT_FORM_STATE, type SmartAlertFormState } from '../../domain/SmartAlertFormState';

export class CreateSmartAlertMapper {
  static toPayload(state: SmartAlertFormState): SmartAlertCreatePayload {
    const minP = state.minPrice.trim() ? parseFloat(state.minPrice.trim()) : undefined;
    const maxP = state.maxPrice.trim() ? parseFloat(state.maxPrice.trim()) : undefined;

    if (typeof minP === 'number' && typeof maxP === 'number' && maxP < minP) {
      throw new Error('Maximum price must be greater than or equal to minimum price');
    }

    const alertName = state.name.trim() || state.keywords.trim() || state.category.trim() || 'Smart Alert';

    return SmartAlertCreateSchema.parse({
      name: alertName,
      criteria: {
        keywords: state.keywords.trim() || undefined,
        category: state.category.trim() || undefined,
        minPrice: minP,
        maxPrice: maxP,
        location: state.location.trim() || undefined,
      },
      radiusKm: state.radiusKm ?? INITIAL_SMART_ALERT_FORM_STATE.radiusKm,
      frequency: state.frequency,
      notificationChannels: ['push'],
    });
  }
}
