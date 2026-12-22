import { API_ROUTES } from '@esparex/shared';
import { apiClient } from '../../../../infrastructure/api/apiClient';
import { ApiSmartAlertRepository } from '../ApiSmartAlertRepository';

jest.mock('../../../../infrastructure/api/apiClient', () => ({
  apiClient: { patch: jest.fn(), post: jest.fn() },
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
});

it('does not automatically replay creation or accept a response without an alert ID', async () => {
  const repository = new ApiSmartAlertRepository();
  const payload = { name: 'Phones', criteria: { location: 'Mumbai' }, frequency: 'daily' as const };
  jest.mocked(apiClient.post).mockResolvedValue({ data: { data: payload } });
  await expect(repository.createSmartAlert(payload)).rejects.toThrow();
  expect(apiClient.post).toHaveBeenCalledWith(API_ROUTES.USER.SMART_ALERTS, payload, {
    'axios-retry': { retries: 0 },
  });
});
