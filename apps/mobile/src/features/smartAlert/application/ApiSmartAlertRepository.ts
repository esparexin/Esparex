import { apiClient } from '../../../infrastructure/api/apiClient';
import { API_ROUTES } from '@esparex/shared';
import { SmartAlertRecordSchema, type SmartAlertRecord as SmartAlert, type SmartAlertCreatePayload, type SmartAlertUpdatePayload } from '@esparex/contracts';
import { ISmartAlertRepository } from './ISmartAlertRepository';

export class ApiSmartAlertRepository implements ISmartAlertRepository {
  async getSmartAlerts(): Promise<SmartAlert[]> {
    const response = await apiClient.get<{ data: unknown } | unknown[]>(API_ROUTES.USER.SMART_ALERTS);
    const resData = response.data;
    return SmartAlertRecordSchema.array().parse(Array.isArray(resData) ? resData : resData?.data ?? []);
  }

  async createSmartAlert(payload: SmartAlertCreatePayload): Promise<SmartAlert> {
    const response = await apiClient.post<{ data: unknown }>(API_ROUTES.USER.SMART_ALERTS, payload, { 'axios-retry': { retries: 0 } });
    return SmartAlertRecordSchema.parse(response.data.data);
  }

  async updateSmartAlert(id: string, payload: SmartAlertUpdatePayload): Promise<SmartAlert> {
    const response = await apiClient.patch<{ data: unknown }>(API_ROUTES.USER.SMART_ALERT_DETAIL(id), payload, {
      'axios-retry': { retries: 0 },
    });
    return SmartAlertRecordSchema.parse(response.data.data);
  }

  async deleteSmartAlert(id: string): Promise<void> {
    await apiClient.delete(API_ROUTES.USER.SMART_ALERT_DETAIL(id));
  }
}
