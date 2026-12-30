import { FEFOEntitlementConsumptionEngine } from '../application/FEFOEntitlementConsumptionEngine';

const mockFind = jest.fn();
const mockUpdate = jest.fn();
const mockDebit = jest.fn();
jest.mock('../../../models/Entitlement', () => ({
  find: (query: unknown) => ({ session: () => ({ lean: () => mockFind(query) }) }),
  updateOne: (...args: unknown[]) => mockUpdate(...args),
}));
jest.mock('../../../models/CreditTransaction', () => ({ create: (...args: unknown[]) => mockDebit(...args) }));

const userId = '123456789012345678901234';
const now = new Date('2026-10-15T10:00:00Z');
beforeEach(() => {
  jest.useFakeTimers({ now });
  jest.clearAllMocks();
  mockUpdate.mockResolvedValue({ modifiedCount: 1 });
});
afterEach(() => { jest.useRealTimers(); });

it('should correctly sort packs by earliest expiresAt first, placing null expiresAt last', async () => {
  mockFind.mockResolvedValue([
    { _id: 'open', remaining: 2, expiresAt: null },
    { _id: 'later', remaining: 1, expiresAt: new Date('2026-11-01') },
    { _id: 'today', remaining: 1, expiresAt: now },
  ]);
  const result = await FEFOEntitlementConsumptionEngine.consumeFEFO({ userId, type: 'AD_POSTING', amount: 3 });
  expect(mockFind).toHaveBeenCalledWith(expect.objectContaining({
    sourceType: 'PURCHASED_PACK', status: 'ACTIVE', startsAt: { $lte: now },
    $or: [{ expiresAt: { $gte: now } }, { expiresAt: null }],
  }));
  expect(result.packsAffected).toEqual(['today', 'later', 'open']);
  expect(mockDebit).toHaveBeenCalledTimes(1);
});

it('does not record a debit if another request used the selected alert pack', async () => {
  mockFind.mockResolvedValue([{ _id: 'alert', remaining: 1 }]);
  mockUpdate.mockResolvedValueOnce({ modifiedCount: 0 });
  await expect(FEFOEntitlementConsumptionEngine.consumeFEFO({ userId, type: 'SMART_ALERT_SLOT' }))
    .rejects.toThrow('Purchased entitlement changed');
  expect(mockDebit).not.toHaveBeenCalled();
});
