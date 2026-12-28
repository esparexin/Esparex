/**
 * PlanService — unit tests
 *
 * Verifies that:
 *  - spare_part_listing uses maxParts (not maxServices)
 *  - service uses maxServices
 *  - limits are enforced correctly when quota is exceeded
 */

jest.mock('@esparex/core/domains/boosts/application/services/AdSlotService', () => ({
    withUserPostingLock: jest.fn((_id: string, _ttl: number, fn: () => Promise<unknown>) => fn()),
    getAdPostingBalance: jest.fn(),
    AdSlotService: { consumeSlot: jest.fn() },
    getMonthlyCycleStart: jest.fn(),
}));

const mockFindUserPlan = jest.fn();

jest.mock('@esparex/core/models/UserPlan', () => ({
    __esModule: true,
    default: {
        findOne: mockFindUserPlan,
        findOneAndUpdate: jest.fn(),
        find: jest.fn().mockReturnValue({
            populate: jest.fn().mockReturnValue({
                session: jest.fn().mockReturnThis(),
                lean: jest.fn().mockResolvedValue([]),
            }),
            lean: jest.fn().mockResolvedValue([]),
        }),
    },
}));

jest.mock('@esparex/core/models/Ad', () => ({
    __esModule: true,
    default: {
        countDocuments: jest.fn().mockReturnValue({
            session: jest.fn().mockReturnThis(),
        }),
    },
}));

jest.mock('@esparex/core/models/UserWallet', () => ({
    __esModule: true,
    default: { updateMany: jest.fn() },
}));

const mockFindDefault = jest.fn();
jest.mock('../../models/Plan', () => ({ __esModule: true, default: { findOne: (...args: unknown[]) => mockFindDefault(...args) } }));
import Ad from '../../models/Ad';
import { Types } from 'mongoose';
import UserPlan from '../../models/UserPlan';
import { inventoryLimits } from '../../domains/payments/application/planQueryHelpers';
import { checkPostLimit, renewBusinessPlan } from '../../domains/payments/application/PlanService';

const mockedAd = Ad as any;

beforeEach(() => {
    jest.clearAllMocks();
});

describe('PlanService.checkPostLimit', () => {
    it('honors explicit zero and rejects absent limits without using system thresholds', async () => {
        mockFindDefault.mockResolvedValueOnce({ limits: { maxServices: 0 } }).mockResolvedValueOnce({ limits: {} });
        mockedAd.countDocuments.mockResolvedValue(0);
        await expect(checkPostLimit('user', 'service')).rejects.toMatchObject({ code: 'QUOTA_EXCEEDED' });
        await expect(checkPostLimit('user', 'spare_part_listing')).rejects.toMatchObject({ statusCode: 503 });
    });
    it('counts the current free plan once and preserves separate active additions', async () => {
        mockFindDefault.mockResolvedValueOnce({ limits: { maxServices: 3, maxParts: 0 } });
        const query = UserPlan.find({}).populate('planId');
        jest.mocked(query.lean).mockResolvedValueOnce([
            { planId: { type: 'FREE_DEFAULT', limits: { maxServices: 10, maxParts: 20 } } },
            { planId: { type: 'AD_PACK', limits: { maxServices: 1, maxParts: 4 } } },
        ]);
        const limits = await inventoryLimits('user');
        expect(limits('maxServices')).toBe(4);
        expect(limits('maxParts')).toBe(4);
    });

    describe('spare_part_listing quota', () => {
        it('uses maxParts limit (not maxServices)', async () => {
            // Plan: 5 maxParts, 50 maxServices
            mockFindDefault.mockResolvedValue({ limits: { maxParts: 5, maxServices: 50, maxAds: 10 } });
            // Current count: 4 spare parts active
            mockedAd.countDocuments.mockReturnValue({
                session: jest.fn().mockReturnThis(),
                then: (fn: (n: number) => void) => Promise.resolve(4).then(fn),
            });

            const result = await checkPostLimit('user123', 'spare_part_listing');
            expect(result).toBe(true);

            // Verify it queried with SPARE_PART listingType
            expect(mockedAd.countDocuments).toHaveBeenCalledWith(
                expect.objectContaining({ listingType: 'spare_part' })
            );
        });

        it('throws QUOTA_EXCEEDED when spare part count meets maxParts limit', async () => {
            mockFindDefault.mockResolvedValue({ limits: { maxParts: 3, maxServices: 50, maxAds: 10 } });
            mockedAd.countDocuments.mockReturnValue({
                session: jest.fn().mockReturnThis(),
                then: (fn: (n: number) => void) => Promise.resolve(3).then(fn),
            });

            await expect(checkPostLimit('user123', 'spare_part_listing')).rejects.toMatchObject({
                code: 'QUOTA_EXCEEDED',
            });
        });

        it('does NOT apply maxServices limit to spare parts — would wrongly pass if maxServices pool used', async () => {
            // maxParts: 2, maxServices: 100 (if bug used maxServices, this would pass)
            mockFindDefault.mockResolvedValue({ limits: { maxParts: 2, maxServices: 100, maxAds: 10 } });
            // 2 active spare parts — at limit for maxParts
            mockedAd.countDocuments.mockReturnValue({
                session: jest.fn().mockReturnThis(),
                then: (fn: (n: number) => void) => Promise.resolve(2).then(fn),
            });

            // Should throw because maxParts is 2 and count is 2
            await expect(checkPostLimit('user123', 'spare_part_listing')).rejects.toMatchObject({
                code: 'QUOTA_EXCEEDED',
            });
        });
    });

    describe('service quota', () => {
        it('uses maxServices limit', async () => {
            mockFindDefault.mockResolvedValue({ limits: { maxParts: 5, maxServices: 10, maxAds: 10 } });
            mockedAd.countDocuments.mockReturnValue({
                session: jest.fn().mockReturnThis(),
                then: (fn: (n: number) => void) => Promise.resolve(9).then(fn),
            });

            const result = await checkPostLimit('user123', 'service');
            expect(result).toBe(true);

            expect(mockedAd.countDocuments).toHaveBeenCalledWith(
                expect.objectContaining({ listingType: 'service' })
            );
        });

        it('throws QUOTA_EXCEEDED when service count meets maxServices limit', async () => {
            mockFindDefault.mockResolvedValue({ limits: { maxParts: 100, maxServices: 5, maxAds: 10 } });
            mockedAd.countDocuments.mockReturnValue({
                session: jest.fn().mockReturnThis(),
                then: (fn: (n: number) => void) => Promise.resolve(5).then(fn),
            });

            await expect(checkPostLimit('user123', 'service')).rejects.toMatchObject({
                code: 'QUOTA_EXCEEDED',
            });
        });
    });
});

describe('PlanService.renewBusinessPlan', () => {
    it('rejects malformed identifiers before any query', async () => {
        const id = new Types.ObjectId();
        await expect(renewBusinessPlan(id, 'invalid')).rejects.toMatchObject({ statusCode: 400 });
        await expect(renewBusinessPlan('invalid', id)).rejects.toMatchObject({ statusCode: 400 });
        expect(UserPlan.findOne).not.toHaveBeenCalled();
        expect(UserPlan.findOneAndUpdate).not.toHaveBeenCalled();
    });

    it('matches the same exact IDs for lookup and renewal and extends an active plan', async () => {
        const userId = new Types.ObjectId();
        const planId = new Types.ObjectId();
        const endDate = new Date(Date.now() + 86400000);
        mockFindUserPlan.mockResolvedValueOnce({ endDate });
        await renewBusinessPlan(userId, planId.toHexString(), 2);
        const expected = {
            userId: { $eq: userId.toHexString() },
            planId: { $eq: planId.toHexString() },
        };
        expect(UserPlan.findOne).toHaveBeenCalledWith({ ...expected, status: 'active' });
        expect(UserPlan.findOneAndUpdate).toHaveBeenCalledWith(
            expected,
            { $set: { startDate: expect.any(Date), endDate: new Date(endDate.getTime() + 2 * 86400000), status: 'active' } },
            { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
    });
});
