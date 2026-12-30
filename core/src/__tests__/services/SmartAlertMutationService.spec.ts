jest.mock('../../domains/payments', () => ({
    consumeCredit: jest.fn(),
    credit: jest.fn(),
}));
const mockFindDefault = jest.fn();
jest.mock('../../models/Plan', () => ({ __esModule: true, default: { findOne: (...args: unknown[]) => mockFindDefault(...args) } }));

const mockSession = {};
const mockUsage = jest.fn();
jest.mock('../../models/Entitlement', () => ({
    __esModule: true,
    default: {
        find: jest.fn(),
    },
}));

jest.mock('../../domains/entitlements/application/EntitlementWalletWriter', () => ({
    readMonthlyUsage: () => mockUsage(),
    withWalletTransaction: (_session: unknown, run: (session: object) => unknown) => run(mockSession),
    incrementMonthlyUsage: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../../domains/notifications/application/SmartAlertService', () => ({
    SmartAlertModel: {
        countDocuments: jest.fn(),
        create: jest.fn(),
        findById: jest.fn(),
        findByIdAndDelete: jest.fn(),
    },
}));

jest.mock('../../utils/masterDataResolver', () => ({
    resolveMasterDataIds: jest.fn(),
}));

jest.mock('../../domains/location/application/LocationNormalizer', () => ({
    normalizeCoordinates: jest.fn(),
    normalizeLocation: jest.fn(),
}));

jest.mock('../../models/UserPlan', () => ({
    __esModule: true, default: { findOne: () => ({ lean: async () => null }) },
}));

import mongoose from 'mongoose';
import { resolveBalances } from '../../domains/entitlements/application/EntitlementBalanceService';
import { consumeCredit, credit } from '../../domains/payments';
import Entitlement from '../../models/Entitlement';
import { SmartAlertModel } from '../../domains/notifications/application/SmartAlertService';
import { resolveMasterDataIds } from '../../utils/masterDataResolver';
import {
    normalizeCoordinates,
    normalizeLocation,
} from '../../domains/location/application/LocationNormalizer';
import {
    createSmartAlertMutation,
    deleteSmartAlertMutation,
    toggleSmartAlertStatusMutation,
} from '../../domains/notifications';
import { incrementMonthlyUsage } from '../../domains/entitlements/application/EntitlementWalletWriter';

const mockedIncrementMonthlyUsage = incrementMonthlyUsage as jest.Mock;

const mockedConsumeCredit = consumeCredit as jest.Mock;
const mockedCredit = credit as jest.Mock;
const mockedSmartAlertModel = SmartAlertModel as Record<keyof typeof SmartAlertModel, jest.Mock>;
const mockedResolveMasterDataIds = resolveMasterDataIds as jest.Mock;
const mockedNormalizeCoordinates = normalizeCoordinates as jest.Mock;
const mockedNormalizeLocation = normalizeLocation as jest.Mock;

const makeUser = () => ({
    _id: new mongoose.Types.ObjectId(),
});

const phoneAlert = (name: string) => ({
    user: makeUser(),
    body: { name, criteria: { category: 'phones' }, radiusKm: 10 },
});

const makeAlert = (overrides: Record<string, unknown> = {}) => ({
    _id: new mongoose.Types.ObjectId(),
    userId: new mongoose.Types.ObjectId(),
    isActive: true,
    save: jest.fn().mockResolvedValue(undefined),
    ...overrides,
});

beforeEach(() => {
    jest.clearAllMocks();
    (Entitlement.find as jest.Mock).mockReturnValue({ lean: async () => [] });

    mockFindDefault.mockResolvedValue({ limits: { smartAlerts: 1 } });
    mockUsage.mockResolvedValue({ used: 0 });
    mockedSmartAlertModel.countDocuments.mockResolvedValue(0);
    mockedSmartAlertModel.create.mockImplementation(async (payload: object[]) => payload);
    mockedResolveMasterDataIds.mockResolvedValue({});
    mockedNormalizeCoordinates.mockReturnValue(undefined);
    mockedNormalizeLocation.mockResolvedValue({
        locationId: new mongoose.Types.ObjectId(),
        display: 'Hyderabad',
        coordinates: { type: 'Point', coordinates: [78.4867, 17.385] },
    });
});

describe('SmartAlertMutationService', () => {
    it.each([
        [0, 0, 0, false], [2, 1, 0, true], [2, 2, 0, false], [1, 3, 1, true],
    ] as const)('aligns Benefits with creation for limit %i, used %i, paid %i', async (smartAlerts, used, paid, allowed) => {
        const input = phoneAlert('Local availability');
        mockFindDefault.mockResolvedValue({ limits: { smartAlerts, maxAds: 1 } });
        mockUsage.mockResolvedValue({ used });
        const rows = paid ? [{ type: 'SMART_ALERT_SLOT', sourceType: 'PURCHASED_PACK', remaining: paid }] : [];
        (Entitlement.find as jest.Mock).mockReturnValue({
            lean: async () => rows, session: () => ({ lean: async () => [] }),
        });
        const balances = await resolveBalances(String(input.user._id));
        expect(balances.canCreateSmartAlert).toBe(allowed);
        expect(Entitlement.find).toHaveBeenCalledTimes(2);
        if (allowed) await expect(createSmartAlertMutation(input)).resolves.toBeDefined();
        else await expect(createSmartAlertMutation(input)).rejects.toMatchObject({ statusCode: 403 });
    });

    it('does not spend or grant a slot for zero free allowance and no paid credits', async () => {
        mockFindDefault.mockResolvedValueOnce({ limits: { smartAlerts: 0 } });
        await expect(createSmartAlertMutation(phoneAlert('No slots'))).rejects.toMatchObject({ statusCode: 403 });
        expect(mockedConsumeCredit).not.toHaveBeenCalled();
        expect(mockedIncrementMonthlyUsage).not.toHaveBeenCalled();
        expect(mockedSmartAlertModel.create).not.toHaveBeenCalled();
    });

    it('consumes a wallet slot when creating beyond the monthly plan limit', async () => {
        mockUsage.mockResolvedValue({ used: 1 });
        (Entitlement.find as jest.Mock).mockReturnValue({
            lean: jest.fn().mockResolvedValue([
                { remaining: 1, type: 'SMART_ALERT_SLOT', status: 'ACTIVE' },
            ]),
        });

        const alert = await createSmartAlertMutation(phoneAlert('Repair alerts'));

        expect(mockedConsumeCredit).toHaveBeenCalledWith(
            expect.objectContaining({
                creditType: 'smartAlertSlots',
                amount: 1,
                metadata: { action: 'create_smart_alert' },
            })
        );
        expect(mockedIncrementMonthlyUsage).not.toHaveBeenCalled();
        expect(mockedSmartAlertModel.create).toHaveBeenCalled();
        expect(mockedSmartAlertModel.create).toHaveBeenCalledWith(expect.any(Array), { session: mockSession });
        expect(alert).toBeDefined();
    });

    it('throws 403 AppError when monthly plan limit is reached and no active paid slots are available', async () => {
        mockUsage.mockResolvedValue({ used: 1 });
        (Entitlement.find as jest.Mock).mockReturnValue({
            lean: jest.fn().mockResolvedValue([]),
        });

        await expect(
            createSmartAlertMutation(phoneAlert('Exceeded alert'))
        ).rejects.toThrow(/Smart Alert monthly limit reached/);
    });

    it('allows admin deletion of an active alert without restoring the slot (non-refundable quota)', async () => {
        const ownerId = new mongoose.Types.ObjectId();
        mockedSmartAlertModel.findById.mockResolvedValue(
            makeAlert({
                userId: ownerId,
                isActive: true,
            })
        );

        const result = await deleteSmartAlertMutation({
            alertId: new mongoose.Types.ObjectId().toString(),
            admin: { _id: new mongoose.Types.ObjectId().toString() },
        });

        expect(mockedCredit).not.toHaveBeenCalled();
        expect(mockedSmartAlertModel.findByIdAndDelete).toHaveBeenCalled();
        expect(result).toEqual(expect.objectContaining({ deleted: true }));
    });

    it('does not restore a wallet slot when deactivating an alert (non-refundable quota)', async () => {
        const ownerId = new mongoose.Types.ObjectId();
        const alert = makeAlert({
            userId: ownerId,
            isActive: true,
        });
        mockedSmartAlertModel.findById.mockResolvedValue(alert);

        const updated = await toggleSmartAlertStatusMutation({
            alertId: new mongoose.Types.ObjectId().toString(),
            user: { _id: ownerId },
        });

        expect(mockedCredit).not.toHaveBeenCalled();
        expect(alert.save).toHaveBeenCalled();
        expect(updated.isActive).toBe(false);
    });

    it('rejects reactivation after the deadline without returning monthly credits', async () => {
        const user = makeUser();
        const alert = makeAlert({ userId: user._id, expiresAt: new Date(0), isActive: false });
        mockedSmartAlertModel.findById.mockResolvedValue(alert);
        await expect(toggleSmartAlertStatusMutation({ alertId: alert._id.toString(), user }))
            .rejects.toMatchObject({ code: 'SMART_ALERT_EXPIRED' });
        expect(alert.save).not.toHaveBeenCalled();
        expect(mockedCredit).not.toHaveBeenCalled();
    });

    it('bounds the atomic increment by the current Admin limit', async () => {
        mockFindDefault.mockResolvedValueOnce({ limits: { smartAlerts: 7 } });
        await createSmartAlertMutation(phoneAlert('Configured'));
        expect(mockedIncrementMonthlyUsage).toHaveBeenCalledWith(expect.objectContaining({ plan: { limits: { smartAlerts: 7 } }, session: mockSession }));
    });

    it('grants baseline 2 free smart alerts to free users without active plans and increments monthly usage', async () => {
        mockFindDefault.mockResolvedValue({ limits: { smartAlerts: 2 } });
        mockUsage.mockResolvedValue({ used: 0 });

        const alert = await createSmartAlertMutation(phoneAlert('Free alert'));

        expect(mockedConsumeCredit).not.toHaveBeenCalled();
        // P0-6: monthly usage increments funnel through the entitlements-owned
        // write API (transactional — the old no-session UserWallet.updateOne is gone).
        expect(mockedIncrementMonthlyUsage).toHaveBeenCalledWith(
            expect.objectContaining({ field: 'monthlyFreeAlertsUsed', plan: { limits: { smartAlerts: 2 } }, session: mockSession })
        );
        expect(mockedSmartAlertModel.create).toHaveBeenCalled();
        expect(mockedSmartAlertModel.create).toHaveBeenCalledWith(expect.any(Array), { session: mockSession });
        expect(alert).toBeDefined();
    });
});

