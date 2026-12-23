import { apiClient } from '../../../infrastructure/api/apiClient';
import { API_ROUTES } from '@esparex/shared';
import { SmartAlertListEnvelopeSchema, SmartAlertMutationEnvelopeSchema, SmartAlertDeleteEnvelopeSchema, type SmartAlertRecord as SmartAlert, type SmartAlertCreatePayload, type SmartAlertUpdatePayload } from '@esparex/contracts';
import { ISmartAlertRepository } from './ISmartAlertRepository';

// Older native responses wrapped data without the success flag.
function mutationRecord(envelope: unknown) {
  const payload = envelope && typeof envelope === 'object' && !('success' in envelope)
    ? { ...envelope, success: true } : envelope;
  return SmartAlertMutationEnvelopeSchema.parse(payload).data;
}

export class ApiSmartAlertRepository implements ISmartAlertRepository {
  async getSmartAlerts(): Promise<SmartAlert[]> {
    const response = await apiClient.get<{ data: unknown } | unknown[]>(API_ROUTES.USER.SMART_ALERTS);
    const resData = response.data;
    return SmartAlertListEnvelopeSchema.parse(Array.isArray(resData) ? { success: true, data: resData } : resData).data;
  }

  async createSmartAlert(payload: SmartAlertCreatePayload): Promise<SmartAlert> {
    const response = await apiClient.post<{ data: unknown }>(API_ROUTES.USER.SMART_ALERTS, payload, { 'axios-retry': { retries: 0 } });
    return mutationRecord(response.data);
  }

  async updateSmartAlert(id: string, payload: SmartAlertUpdatePayload): Promise<SmartAlert> {
    const response = await apiClient.patch<{ data: unknown }>(API_ROUTES.USER.SMART_ALERT_DETAIL(id), payload, {
      'axios-retry': { retries: 0 },
    });
    return mutationRecord(response.data);
  }

  async deleteSmartAlert(id: string): Promise<void> {
    const response = await apiClient.delete(API_ROUTES.USER.SMART_ALERT_DETAIL(id));
    SmartAlertDeleteEnvelopeSchema.parse(response.data);
  }
}
