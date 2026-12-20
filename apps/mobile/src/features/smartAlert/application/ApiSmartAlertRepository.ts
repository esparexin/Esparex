import { apiClient } from '../../../infrastructure/api/apiClient';
import { API_ROUTES } from '@esparex/shared';
import { SmartAlertRecordSchema, type SmartAlertRecord as SmartAlert } from '@esparex/contracts';
import { SmartAlertFormState } from '../domain/SmartAlertFormState';
import { ISmartAlertRepository } from './ISmartAlertRepository';
import { CreateSmartAlertMapper } from './mappers/CreateSmartAlertMapper';

export class ApiSmartAlertRepository implements ISmartAlertRepository {
  async getSmartAlerts(): Promise<SmartAlert[]> {
    const response = await apiClient.get<{ data: unknown } | unknown[]>(API_ROUTES.USER.SMART_ALERTS);
    const resData = response.data;
    return SmartAlertRecordSchema.array().parse(Array.isArray(resData) ? resData : resData?.data ?? []);
  }

  async createSmartAlert(state: SmartAlertFormState): Promise<SmartAlert> {
    const payload = CreateSmartAlertMapper.toPayload(state);
    const response = await apiClient.post<{ data: unknown }>(API_ROUTES.USER.SMART_ALERTS, payload);
    return SmartAlertRecordSchema.parse(response.data.data);
  }

  async updateSmartAlert(id: string, state: Partial<SmartAlertFormState>): Promise<SmartAlert> {
    const response = await apiClient.patch<{ data: unknown }>(API_ROUTES.USER.SMART_ALERT_DETAIL(id), state);
    return SmartAlertRecordSchema.parse(response.data.data);
  }

  async deleteSmartAlert(id: string): Promise<void> {
    await apiClient.delete(API_ROUTES.USER.SMART_ALERT_DETAIL(id));
  }
}
