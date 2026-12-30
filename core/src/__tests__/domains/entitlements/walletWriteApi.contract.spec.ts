import { walletAdjustmentSchema } from '@esparex/contracts';
import * as fs from 'fs';
import * as path from 'path';
import { getActiveFreeDefaultPlan } from '../../../domains/payments/application/planQueryHelpers';
import { withWalletTransaction, provisionMonthlyUsage, readMonthlyUsage } from '../../../domains/entitlements/application/EntitlementWalletWriter';

const mockUpdateOne = jest.fn();
const mockFindOneAndUpdate = jest.fn();
const mockRows = jest.fn();
const mockAggregate = jest.fn();
const mockCreate = jest.fn();
jest.mock('../../../models/UserWallet', () => ({
    findOneAndUpdate: (...args: unknown[]) => mockFindOneAndUpdate(...args),
}));
jest.mock('../../../models/Entitlement', () => ({
    find: () => ({ limit: () => ({ session: () => ({ lean: mockRows }) }) }),
    updateOne: (...args: unknown[]) => mockUpdateOne(...args),
    aggregate: (...args: unknown[]) => mockAggregate(...args),
    create: (...args: unknown[]) => mockCreate(...args),
}));
jest.mock('../../../models/Plan', () => ({
    findOne: async () => ({ _id: 'plan', limits: { maxAds: 8, smartAlerts: 3 } }),
}));
jest.mock('../../../models/UserPlan', () => ({}));
const mockStartSession = jest.fn();
jest.mock('../../../config/db', () => ({
    getUserConnection: () => ({ startSession: (...args: unknown[]) => mockStartSession(...args) }),
}));
import {
    getMonthlyCycleStart,
    resetMonthlyCycleForUser,
    resetMonthlyCycleBulk,
    incrementMonthlyUsage,
    adjustWalletCredits,
    bootstrapWallet,
} from '../../../domains/entitlements/application/EntitlementWalletWriter';
const USER_ID = '123456789012345678901234';
const prior = { _id: 'usage', sourceId: 'plan', consumed: 2, remaining: 1, quantity: 3,
    status: 'ACTIVE', startsAt: new Date('2020-01-01'), expiresAt: null };
const mockSession = {
    startTransaction: jest.fn(), inTransaction: () => true,
    commitTransaction: jest.fn().mockResolvedValue(undefined),
    abortTransaction: jest.fn().mockResolvedValue(undefined),
    endSession: jest.fn(),
};
beforeEach(() => {
    jest.clearAllMocks();
    mockStartSession.mockResolvedValue(mockSession);
    mockRows.mockResolvedValue([prior]);
    mockAggregate.mockReturnValue({ cursor: () => [{ row: prior }] });
    mockUpdateOne.mockResolvedValue({ modifiedCount: 1 });
    mockFindOneAndUpdate.mockResolvedValue({ userId: USER_ID });
});
describe('EntitlementWalletWriter contract (P0-6)', () => {
    // Preserve the original regression identifiers while moving both counters off wallets.
    it('covers every monthly* schema path plus the reset marker', async () => {
        const plan = await getActiveFreeDefaultPlan();
        const now = new Date('2026-10-12');
        await withWalletTransaction(undefined, session => provisionMonthlyUsage(USER_ID, plan, now, session));
        expect(mockCreate).toHaveBeenCalledWith([
            expect.objectContaining({ type: 'AD_POSTING', quantity: 8, consumed: 0, startsAt: getMonthlyCycleStart(now) }),
            expect.objectContaining({ type: 'SMART_ALERT_SLOT', quantity: 3, consumed: 0, startsAt: getMonthlyCycleStart(now) }),
        ], { session: mockSession, ordered: true });
        expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
    });

    it('bulk reset zeroes ALL monthly counters and stamps the cycle start', async () => {
        const { cycleStart, modifiedCount } = await resetMonthlyCycleBulk();
        expect(modifiedCount).toBe(2);
        for (const [filter, update] of mockUpdateOne.mock.calls) {
            expect(filter.sourceType).toBe('FREE_ALLOWANCE');
            expect(update.$set).toMatchObject({ consumed: 0, startsAt: cycleStart,
                remaining: filter.type === 'AD_POSTING' ? 8 : 3 });
        }
    });

    it('bulk reset only touches wallets whose marker predates the cycle', async () => {
        const { cycleStart } = await resetMonthlyCycleBulk();
        expect(mockAggregate.mock.calls[0][0][2].$match).toEqual({ count: 1, 'row.startsAt': { $lt: cycleStart } });
        expect(mockUpdateOne.mock.calls[0][0]).toMatchObject({ startsAt: prior.startsAt, consumed: prior.consumed });
        expect(mockFindOneAndUpdate).not.toHaveBeenCalled();
    });

    it('lazy per-user reset uses the identical field set (no drift)', async () => {
        await resetMonthlyCycleForUser({ userId: USER_ID });
        expect(mockUpdateOne).toHaveBeenCalledTimes(2);
        expect(mockUpdateOne.mock.calls[0][1].$set).toMatchObject({ consumed: 0, startsAt: getMonthlyCycleStart() });
        expect(String(mockAggregate.mock.calls[0][0][0].$match.userId)).toBe(USER_ID);
    });

    it('lazy reset is a no-op when the marker is current', async () => {
        mockAggregate.mockReturnValue({ cursor: () => [{ row: { ...prior, startsAt: getMonthlyCycleStart() } }] });
        await resetMonthlyCycleForUser({ userId: USER_ID });
        expect(mockUpdateOne).not.toHaveBeenCalled();
    });

    it.each([[], [prior, prior], [{ ...prior, consumed: null }], [{ ...prior, remaining: 0 }]].map(rows => ({ rows })))(
        'never infers zero from ambiguous or incomplete history %#', async ({ rows }) => {
            mockRows.mockResolvedValue(rows);
            await expect(readMonthlyUsage(USER_ID, 'monthlyFreeAdsUsed')).rejects.toMatchObject({ statusCode: 503 });
            expect(mockUpdateOne).not.toHaveBeenCalled();
        });

    it('preserves verified current-cycle consumption through a plan change and rolls back a failed write', async () => {
        const plan = await getActiveFreeDefaultPlan();
        mockRows.mockResolvedValue([{ ...prior, startsAt: getMonthlyCycleStart() }]);
        const params = { userId: USER_ID, field: 'monthlyFreeAdsUsed', plan } as const;
        await incrementMonthlyUsage(params);
        expect(mockUpdateOne.mock.calls[0][1].$set).toMatchObject({ consumed: 3, remaining: 5 });
        mockUpdateOne.mockResolvedValueOnce({ modifiedCount: 0 });
        await expect(incrementMonthlyUsage(params)).rejects.toMatchObject({ statusCode: 409 });
        expect(mockSession.abortTransaction).toHaveBeenCalledTimes(1);
        expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
    });

    it('incrementMonthlyUsage opens its own session+transaction when the caller has none', async () => {
        const plan = await getActiveFreeDefaultPlan();
        await incrementMonthlyUsage({ userId: USER_ID, field: 'monthlyFreeAlertsUsed', plan });
        expect(mockSession.startTransaction).toHaveBeenCalledTimes(1);
        expect(mockUpdateOne).toHaveBeenCalledWith(expect.objectContaining({ consumed: 2 }),
            { $set: expect.objectContaining({ consumed: 1, remaining: 2 }) }, { upsert: false, session: mockSession });
        expect(mockSession.commitTransaction).toHaveBeenCalledTimes(1);
    });

    it('reuses the caller session when one is provided', async () => {
        const plan = await getActiveFreeDefaultPlan();
        await withWalletTransaction(undefined, session =>
            incrementMonthlyUsage({ userId: USER_ID, field: 'monthlyFreeAdsUsed', plan, session }));
        expect(mockStartSession).toHaveBeenCalledTimes(1);
        expect(mockUpdateOne.mock.calls[0][2]).toEqual({ upsert: false, session: mockSession });
    });

    describe('single write API surface', () => {
        it('adjustWalletCredits routes $inc through a transaction', async () => {
            await adjustWalletCredits({ userId: USER_ID, delta: { adCredits: 3 } });

            expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
                { userId: USER_ID },
                { $inc: { adCredits: 3 } },
                expect.objectContaining({ returnDocument: 'after', upsert: false, session: mockSession })
            );
        });

        it('bootstrapWallet upserts the documented defaults idempotently', async () => {
            await bootstrapWallet({ userId: USER_ID });

            expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
                { userId: USER_ID },
                {
                    $setOnInsert: expect.objectContaining({
                        adCredits: 0,
                        boostCredits: 0,
                        spotlightCredits: 0,
                        smartAlertSlots: 2,
                    }),
                },
                expect.objectContaining({ upsert: true, returnDocument: 'after', setDefaultsOnInsert: true })
            );
        });
    });

    describe('single-API funnel (source scan)', () => {
        const CORE_SRC = path.resolve(__dirname, '../../..');
        const WRITE_PATTERN = /UserWallet\.(updateOne|updateMany|findOneAndUpdate|findOneAndReplace)\s*\(/;
        // Retired promotion flow — deprecated, deletion approved only in Phase 4 (§4).
        const ALLOWLIST = new Set([
            'core/src/domains/entitlements/application/EntitlementWalletWriter.ts',
            'core/src/domains/payments/application/PromotionService.ts',
        ]);

        const collectTsFiles = (dir: string): string[] => {
            const out: string[] = [];
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                    if (['node_modules', 'dist', 'coverage'].includes(entry.name)) continue;
                    out.push(...collectTsFiles(full));
                } else if (entry.isFile() && full.endsWith('.ts') && !full.endsWith('.spec.ts') && !full.endsWith('.test.ts')) {
                    out.push(full);
                }
            }
            return out;
        };

        it('no UserWallet update call sites exist outside entitlements (except the retired flow)', () => {
            const offenders: string[] = [];
            for (const file of collectTsFiles(CORE_SRC)) {
                const rel = path.relative(path.resolve(__dirname, '../../../../..'), file);
                if (ALLOWLIST.has(rel)) continue;
                const content = fs.readFileSync(file, 'utf8');
                if (WRITE_PATTERN.test(content)) {
                    offenders.push(rel);
                }
            }
            expect(offenders).toEqual([]);
        });
    });
});

describe('Wallet adjustment request contract', () => {
    const request = { userId: '0123456789abcdef01234567', reason: 'Correction', type: 'credit', amount: 1 };

    it.each(['credit', 'debit', 'refund', 'penalty', 'bonus', 'correction'])('accepts %s at either limit', type => {
        for (const amount of [-100000, 100000]) {
            const input = { ...request, type, amount, reference: '', metadata: { source: 'review' } };
            expect(walletAdjustmentSchema.parse(input)).toEqual(input);
        }
    });

    it.each([{ amount: 0 }, { amount: 100001 }, { amount: -100001 }, { userId: 'invalid' },
        { reason: 'short' }, { reason: 'x'.repeat(501) }, { reference: 'x'.repeat(101) }, { type: 'invalid' }])(
        'rejects invalid fields %j', fields => expect(walletAdjustmentSchema.safeParse({ ...request, ...fields }).success).toBe(false),
    );
});
