import { PLATFORM_QUOTAS } from '@esparex/contracts';
import { PlansWalletMapper } from '../../domains/payments/mappers/PlansWalletMapper';

describe('Architecture SSOT Gate: Plans, Wallet & Smart Alert Quota Consistency', () => {
    it('enforces canonical platform quota baseline constants', () => {
        expect(PLATFORM_QUOTAS.FREE_SMART_ALERT_LIMIT).toBe(2);
        expect(PLATFORM_QUOTAS.FREE_MONTHLY_AD_LIMIT).toBe(5);
    });

    it('maps freeAlertSlotsBase from PLATFORM_QUOTAS and computes total slots without double-counting', () => {
        const dto = PlansWalletMapper.mapToV1DTO({
            userWallet: {
                userId: 'user_123',
                monthlyFreeAdsUsed: 1,
            },
            entitlements: [
                {
                    type: 'SMART_ALERT_SLOT',
                    status: 'ACTIVE',
                    remaining: 3,
                    startsAt: new Date(),
                },
            ],
            boosts: [],
            creditTransactions: [],
            paymentTransactions: [],
        });

        // free base is 2
        expect(dto.wallet.freeAlertSlotsBase).toBe(PLATFORM_QUOTAS.FREE_SMART_ALERT_LIMIT);
        expect(dto.wallet.paidAlertSlots).toBe(3);
        // total alert slots = 2 free base + 3 paid = 5
        expect(dto.wallet.smartAlertSlots).toBe(5);
        // default free ads limit is 5
        expect(dto.wallet.monthlyFreeAdsTotal).toBe(PLATFORM_QUOTAS.FREE_MONTHLY_AD_LIMIT);
        expect(dto.wallet.monthlyFreeAdsRemaining).toBe(4);
    });

    it('preserves free user defaults when no paid entitlements exist', () => {
        const dto = PlansWalletMapper.mapToV1DTO({
            userWallet: {
                userId: 'user_456',
                smartAlertSlots: 2,
            },
            entitlements: [],
            boosts: [],
            creditTransactions: [],
            paymentTransactions: [],
        });

        expect(dto.wallet.freeAlertSlotsBase).toBe(2);
        expect(dto.wallet.paidAlertSlots).toBe(0);
        expect(dto.wallet.smartAlertSlots).toBe(2);
    });
});

describe('Wallet dashboard boundaries', () => {
    const now = Date.parse('2026-12-15T00:00:00Z');
    beforeEach(() => { jest.useFakeTimers().setSystemTime(now); });
    afterEach(() => { jest.useRealTimers(); });

    it('distinguishes missing snapshots from an empty authoritative ledger', () => {
        const userWallet = { adCredits: 4, smartAlertSlots: 6 };
        const missing = PlansWalletMapper.mapToV1DTO({ userWallet });
        const empty = PlansWalletMapper.mapToV1DTO({ userWallet, entitlements: [] });
        expect(missing.wallet).toMatchObject({ paidAdCredits: 4, paidAlertSlots: 4 });
        expect(empty.wallet).toMatchObject({ paidAdCredits: 0, paidAlertSlots: 0 });
    });

    it('retains credits through the expiry instant and excludes exhausted and revoked balances', () => {
        const dto = PlansWalletMapper.mapToV1DTO({
            entitlements: [
                { type: 'AD_POSTING', remaining: 1, expiresAt: new Date(now) },
                { type: 'AD_POSTING', remaining: 2, expiresAt: new Date(now - 1000) },
                { type: 'AD_POSTING', remaining: 3, status: 'EXHAUSTED' },
                { type: 'AD_POSTING', remaining: 4, status: 'REVOKED' },
            ],
        });
        expect(dto.wallet.paidAdCredits).toBe(1);
        expect(dto.creditPacks[1]).toMatchObject({ status: 'EXPIRED', remaining: 0 });
    });

    it('excludes internal adjustments and pending orders at the fifteen-minute cutoff', () => {
        const dto = PlansWalletMapper.mapToV1DTO({
            paymentTransactions: [
                { orderId: 'old', status: 'PENDING', createdAt: new Date(now - 900000) },
                { orderId: 'recent', status: 'CREATED', createdAt: new Date(now - 899000) },
                { orderId: 'internal', status: 'SUCCESS', amount: 0, metadata: { operation: 'credit' } },
                { orderId: 'paid', status: 'CAPTURED', amount: 10 },
            ],
        });
        expect(dto.recentPayments.map(order => order.orderId)).toEqual(['recent', 'paid']);
    });
});
