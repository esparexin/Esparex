/**
 * C-15 CONTRACT — ad-slot balance agreement.
 *
 * DECISION-GATE §3: ad-slot balance is canonical in the boosts domain
 * (`getAdPostingBalance`); payments' `getPostingBalanceByUserId` must agree
 * with it exactly (it delegates). This test pins the agreement at the value
 * level: both APIs, driven by the same usage and purchases, return the identical
 * balance object. Any future fork of the balance math breaks this test.
 */


const USER_ID = 'user_balance_1';
const CYCLE_START = new Date(Date.UTC(2026, 9, 1, 0, 0, 0, 0));

const mockPlan = jest.fn().mockResolvedValue({ limits: { maxAds: 5 }, credits: 0 });
const mockUsage = jest.fn();
const mockUpdateOne = jest.fn();
jest.mock('../../../models/UserWallet', () => ({ __esModule: true, default: {} }));

jest.mock('../../../models/Plan', () => ({
  __esModule: true,
  default: {
    findOne: (filter: unknown) => mockPlan(filter),
  },
}));

jest.mock('../../../models/UserPlan', () => ({ __esModule: true, default: { find: jest.fn() } }));
const mockPaidPacks = jest.fn();
jest.mock('../../../models/Entitlement', () => ({ __esModule: true, default: {
  find: (filter: { sourceType: string }) => ({
    limit: jest.fn().mockReturnThis(),
    session: () => ({ lean: () => filter.sourceType === 'FREE_ALLOWANCE' ? mockUsage() : mockPaidPacks(filter) }),
  }),
  updateOne: (...args: unknown[]) => mockUpdateOne(...args),
} }));
jest.mock('../../../models/CreditTransaction', () => ({ __esModule: true, default: { create: jest.fn() } }));
jest.mock('../../../models/Ad', () => ({ __esModule: true, default: {} }));

jest.mock('../../../config/redis', () => ({ __esModule: true, default: {} }));
jest.mock('../../../config/db', () => ({
  getUserConnection: () => ({ startSession: async () => ({
    startTransaction: jest.fn(), commitTransaction: jest.fn(), abortTransaction: jest.fn(), endSession: jest.fn(),
  }) }),
}));
jest.mock('../../../domains/payments/application/WalletService', () => ({
  getWallet: jest.fn(),
  TransactionModel: { find: jest.fn(), countDocuments: jest.fn() },
}));
jest.mock('../../../utils/redisCache/invalidation', () => ({
  invalidatePlansWallet: jest.fn().mockResolvedValue(undefined),
}));

import { invalidatePlansWallet } from '../../../utils/redisCache/invalidation';
import UserPlan from '../../../models/UserPlan';
import CreditTransaction from '../../../models/CreditTransaction';
import { AdSlotService, getAdPostingBalance } from '../../../domains/boosts/application/services/AdSlotService';
import { getPostingBalanceByUserId } from '../../../domains/payments/application/WalletQueryService';

function usageRows(...values: number[]) {
  mockUsage.mockResolvedValue(values.map(consumed => ({
    _id: 'usage', startsAt: CYCLE_START, consumed, quantity: 5, remaining: Math.max(0, 5 - consumed),
    sourceId: 'plan', status: consumed >= 5 ? 'EXHAUSTED' : 'ACTIVE', expiresAt: null,
  })));
}

beforeEach(() => {
  jest.useFakeTimers({ now: CYCLE_START });
  jest.clearAllMocks();
  mockPaidPacks.mockResolvedValue([{ remaining: 7 }]);
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ad-slot balance agreement (C-15)', () => {
  it('getPostingBalanceByUserId agrees exactly with getAdPostingBalance', async () => {
    usageRows(2);
    const viaBoosts = await getAdPostingBalance(USER_ID);
    const viaPayments = await getPostingBalanceByUserId(USER_ID);
    expect(viaPayments).toEqual(viaBoosts);
    expect(mockPlan).toHaveBeenCalledWith({ type: 'FREE_DEFAULT', isDefault: true, active: true, isSystemPlan: true });
    expect(UserPlan.find).not.toHaveBeenCalled();
  });

  it('computes the documented balance shape from wallet state', async () => {
    usageRows(2);
    // freeLimit 5 (default plan) - freeUsed 2 = freeRemaining 3; paidCredits 7
    await expect(getAdPostingBalance(USER_ID)).resolves.toEqual({
      freeLimit: 5,
      freeUsed: 2,
      freeRemaining: 3,
      paidCredits: 7,
      totalRemaining: 10,
    });
  });

  it('clamps negative/over-limit usage instead of drifting', async () => {
    usageRows(9);
    mockPaidPacks.mockResolvedValue([]);
    const balance = await getPostingBalanceByUserId(USER_ID);
    expect(balance.freeRemaining).toBe(0);
    expect(balance.totalRemaining).toBe(0);
    expect(balance).toEqual(await getAdPostingBalance(USER_ID));
  });

  it('reads (not writes) when the cycle marker is current', async () => {
    usageRows(2);
    await getPostingBalanceByUserId(USER_ID);
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });

  it('resets stale usage at the UTC year boundary and reloads paid credits', async () => {
    const january = new Date('2027-01-01T00:00:00Z');
    jest.setSystemTime(january);
    usageRows(3);
    const balance = await getPostingBalanceByUserId(USER_ID);
    expect(mockUpdateOne).not.toHaveBeenCalled();
    expect(balance).toMatchObject({ freeRemaining: 5, paidCredits: 7, totalRemaining: 12 });
  });
});

describe('production ad posting during payment containment', () => {
  beforeEach(() => {
    jest.replaceProperty(process, 'env', { ...process.env, NODE_ENV: 'production' });
  });
  afterEach(() => { jest.restoreAllMocks(); });

  it('consumes the last free allowance exactly once and refuses a stale second reservation', async () => {
    usageRows(4);
    const owner = '123456789012345678901234';
    mockUpdateOne.mockResolvedValueOnce({ modifiedCount: 1 }).mockResolvedValueOnce({ modifiedCount: 0 });
    await expect(AdSlotService.consumeSlot(owner)).resolves.toEqual({ source: 'free_slot' });
    expect(mockUpdateOne).toHaveBeenCalledWith(
      expect.objectContaining({ userId: owner, sourceType: 'FREE_ALLOWANCE', consumed: 4 }),
      { $set: expect.objectContaining({ consumed: 5, remaining: 0, status: 'EXHAUSTED' }) }, expect.objectContaining({ upsert: false }),
    );
    await expect(AdSlotService.consumeSlot(owner)).rejects.toMatchObject({ statusCode: 409 });
    expect(CreditTransaction.create).toHaveBeenCalledTimes(1);
    expect(invalidatePlansWallet).toHaveBeenCalledTimes(1);
    expect(invalidatePlansWallet).toHaveBeenCalledWith(owner);
  });

  it('uses the configured limit across UTC renewal without writing on reads', async () => {
    usageRows(4);
    jest.setSystemTime(new Date('2026-11-01T00:00:00Z'));
    mockPlan.mockResolvedValueOnce({ limits: { maxAds: 8 } });
    await expect(getAdPostingBalance(USER_ID)).resolves.toMatchObject({ freeUsed: 0, totalRemaining: 8 });
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });

  it('distinguishes an absent ad limit from an explicit zero even with stored credits', async () => {
    usageRows(0);
    mockPlan.mockResolvedValueOnce({ limits: {}, credits: 9 });
    await expect(getAdPostingBalance(USER_ID)).rejects.toMatchObject({ statusCode: 503 });
    mockPlan.mockResolvedValueOnce({ limits: { maxAds: 0 }, credits: 9 });
    await expect(getAdPostingBalance(USER_ID)).resolves.toMatchObject({ freeLimit: 0, totalRemaining: 0 });
  });

  it('rejects a failed plan lookup without substituting a quota', async () => {
    usageRows(1);
    mockPlan.mockRejectedValueOnce(new Error('offline'));
    await expect(getAdPostingBalance(USER_ID)).rejects.toMatchObject({ statusCode: 503 });
  });

  it('includes only free allowance in spendable balance and never falls through to credits', async () => {
    usageRows(4);
    await expect(getAdPostingBalance(USER_ID)).resolves.toMatchObject({ totalRemaining: 1, paidCredits: 7 });
    usageRows(5);
    await expect(AdSlotService.consumeSlot(USER_ID)).rejects.toMatchObject({ statusCode: 503 });
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });

  it.each([{ usage: [] }, { usage: [1, 2] }, { usage: [-1] }])('blocks ambiguous or invalid usage before writes ($usage)', async ({ usage }) => {
    usageRows(...usage);
    await expect(AdSlotService.consumeSlot(USER_ID)).rejects.toMatchObject({ statusCode: 503 });
    expect(mockUpdateOne).not.toHaveBeenCalled();
  });
});

it('does not spend wallet credits without a current purchased pack', async () => {
  usageRows(5);
  mockPaidPacks.mockResolvedValueOnce([]);
  await expect(getAdPostingBalance(USER_ID)).resolves.toMatchObject({ paidCredits: 0, totalRemaining: 0 });
  expect(mockPaidPacks).toHaveBeenCalledWith(expect.objectContaining({
    sourceType: 'PURCHASED_PACK', startsAt: { $lte: CYCLE_START },
    $or: [{ expiresAt: { $gte: CYCLE_START } }, { expiresAt: null }],
  }));
});
