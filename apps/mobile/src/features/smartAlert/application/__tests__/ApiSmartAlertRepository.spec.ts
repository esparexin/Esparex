import { API_ROUTES } from '@esparex/shared';
import { apiClient } from '../../../../infrastructure/api/apiClient';
import { ApiSmartAlertRepository } from '../ApiSmartAlertRepository';

jest.mock('../../../../infrastructure/api/apiClient', () => ({
  apiClient: { get: jest.fn(), patch: jest.fn(), post: jest.fn() },
}));

it('sends edits only to the existing alert via PATCH without automatic retries', async () => {
  const repository = new ApiSmartAlertRepository();
  const id = 'a'.repeat(24);
  const payload = { name: 'Used phones', criteria: { minPrice: 0 } };
  const result = { id, ...payload };
  jest.mocked(apiClient.patch).mockResolvedValue({ data: { data: result } });
  await expect(repository.updateSmartAlert(id, payload)).resolves.toEqual(result);
  expect(apiClient.patch).toHaveBeenCalledWith(API_ROUTES.USER.SMART_ALERT_DETAIL(id), payload, {
    'axios-retry': { retries: 0 },
  });
  expect(apiClient.post).not.toHaveBeenCalled();
  jest.mocked(apiClient.patch).mockResolvedValueOnce({ data: { success: false, data: result } });
  await expect(repository.updateSmartAlert(id, payload)).rejects.toThrow();
});

it('does not automatically replay creation or accept a response without an alert ID', async () => {
  const repository = new ApiSmartAlertRepository();
  const payload = { name: 'Phones', criteria: { location: 'Mumbai' }, frequency: 'daily' as const };
  jest.mocked(apiClient.post).mockResolvedValue({ data: { success: true, data: payload } });
  await expect(repository.createSmartAlert(payload)).rejects.toThrow();
  expect(apiClient.post).toHaveBeenCalledWith(API_ROUTES.USER.SMART_ALERTS, payload, {
    'axios-retry': { retries: 0 },
  });
});

it('rejects failed list envelopes while preserving unwrapped lists', async () => {
  const repository = new ApiSmartAlertRepository();
  const data = [{ id: 'alert', isActive: false, totalMatches: 0 }];
  jest.mocked(apiClient.get).mockResolvedValueOnce({ data: { success: false, data } }).mockResolvedValueOnce({ data });
  await expect(repository.getSmartAlerts()).rejects.toThrow();
  await expect(repository.getSmartAlerts()).resolves.toEqual(data);
});
