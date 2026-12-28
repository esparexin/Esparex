import { plansWalletV1Schema } from '@esparex/contracts';
import { DashboardFacade } from '../application/DashboardFacade';
import redis from '../../../config/redis';
import { PlansWalletMapper } from '../mappers/PlansWalletMapper';

jest.mock('../../../config/redis', () => ({ __esModule: true, default: { get: jest.fn() } }));

const postingBalance = { freeAlertSlotsBase: 2, monthlyFreeAlertsUsed: 0, freeLimit: 10, freeUsed: 3, freeRemaining: 7 };
jest.mock('../../boosts/application/services/AdSlotService', () => ({
  readPostingSnapshot: async () => ({ balance: postingBalance, wallet: { monthlyFreeAlertsUsed: 0 }, freePlan: { limits: { smartAlerts: 2 } } }),
  nextMonthlyResetDate: () => '2027-01-01T00:00:00.000Z',
}));

describe('DashboardFacade', () => {
  it('ignores incompatible cached values and preserves valid empty histories', async () => {
    const get = jest.mocked(redis.get);
    get.mockResolvedValueOnce(JSON.stringify({ wallet: null }));
    expect(await DashboardFacade.getCachedSnapshot('user_123')).toBeNull();
    const snapshot = PlansWalletMapper.mapToV1DTO({ postingBalance, userWallet: { userId: 'user_123', adCredits: 0 } });
    get.mockResolvedValueOnce(JSON.stringify(snapshot));
    expect(await DashboardFacade.getDashboardSnapshot('user_123')).toEqual(snapshot);
  });

  it('should project raw domain data into a valid PlansWalletV1DTO shape', () => {
    const rawData = {
      postingBalance,
      userPlan: {
        planId: { _id: 'plan_123', name: 'Pro Seller Tier', category: 'PRO' },
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-12-31'),
        status: 'active',
      },
      userWallet: {
        userId: 'user_456',
        monthlyFreeAdsTotal: 10,
        monthlyFreeAdsUsed: 3,
        adCredits: 15,
        spotlightCredits: 2,
        boostCredits: 5,
        smartAlertSlots: 2,
      },
      entitlements: [
        {
          _id: 'ent_1',
          type: 'AD_POSTING',
          quantity: 10,
          consumed: 2,
          remaining: 8,
          sourceType: 'PURCHASED_PACK',
          startsAt: new Date('2026-07-01'),
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          status: 'ACTIVE',
        },
      ],
      boosts: [
        {
          _id: 'boost_1',
          entityId: 'ad_999',
          entityTitle: 'MacBook Pro',
          boostType: 'spotlight_cat',
          startsAt: new Date('2026-08-01'),
          endsAt: new Date('2026-08-08'),
        },
      ],
      creditTransactions: [
        {
          _id: 'ctx_1',
          type: 'DEBIT',
          creditPool: 'PURCHASED',
          amount: 0,
          reason: 'Post Ad Listing',
          createdAt: new Date('2026-08-05'),
        },
      ],
      paymentTransactions: [
        {
          _id: 'pay_1',
          amount: 4999,
          currency: 'INR',
          status: 'SUCCESS',
          description: 'Pro Seller Annual',
          createdAt: new Date('2026-01-01'),
        },
      ],
    };

    const dto = PlansWalletMapper.mapToV1DTO(rawData);

    expect(dto).toBeDefined();
    expect(plansWalletV1Schema.parse(dto)).toEqual(dto);
    expect(dto.activePromotions[0].type).toBe('SPOTLIGHT_CAT');
    expect(dto.recentUsage[0].amount).toBe(0);
    expect(plansWalletV1Schema.safeParse({ ...dto, recentUsage: [{ ...dto.recentUsage[0], adPostedAt: null }] }).success).toBe(false);
    expect(dto.subscription?.planName).toBe('Pro Seller Tier');
    expect(dto.subscription?.category).toBe('PRO');
    expect(dto.wallet.monthlyFreeAdsRemaining).toBe(7);
    expect(dto.wallet.paidAdCredits).toBe(8);
    expect(dto.creditPacks.length).toBe(1);
    expect(dto.creditPacks[0].remaining).toBe(8);
    expect(dto.activePromotions.length).toBe(1);
    expect(dto.recentUsage.length).toBe(1);
    expect(dto.recentPayments.length).toBe(1);
  });

  it('should handle missing optional data gracefully', () => {
    const dto = PlansWalletMapper.mapToV1DTO({ postingBalance,
      userWallet: { userId: 'user_123', adCredits: 0 },
    });

    expect(dto).toBeDefined();
    expect(plansWalletV1Schema.parse(dto).subscription).toBeNull();
    expect(dto.wallet.userId).toBe('user_123');
    expect(dto.creditPacks).toEqual([]);
    expect(dto.activePromotions).toEqual([]);
    expect(dto.recentUsage).toEqual([]);
    expect(dto.recentPayments).toEqual([]);
  });
});
