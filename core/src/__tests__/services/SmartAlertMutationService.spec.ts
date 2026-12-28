jest.mock('../../domains/payments', () => ({
    consumeCredit: jest.fn(),
    credit: jest.fn(),
    WalletModel: {
        findOne: jest.fn(),
    },
}));
const mockFindDefault = jest.fn();
jest.mock('../../models/Plan', () => ({ __esModule: true, default: { findOne: (...args: unknown[]) => mockFindDefault(...args) } }));

jest.mock('../../models/UserWallet', () => ({
    __esModule: true,
    default: {
        findOne: jest.fn(),
        updateOne: jest.fn(),
    },
}));

jest.mock('../../models/Entitlement', () => ({
    __esModule: true,
    default: {
        find: jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue([]),
        }),
    },
}));

jest.mock('../../domains/entitlements/application/EntitlementWalletWriter', () => ({
    resetMonthlyCycleForUser: jest.fn().mockResolvedValue(undefined),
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

import mongoose from 'mongoose';
import { consumeCredit, credit, WalletModel } from '../../domains/payments';
import UserWallet from '../../models/UserWallet';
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
const mockedWalletFindOne = WalletModel.findOne as jest.Mock;
const mockedUserWalletFindOne = UserWallet.findOne as jest.Mock;
const mockedSmartAlertModel = SmartAlertModel as any;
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

    mockFindDefault.mockResolvedValue({ limits: { smartAlerts: 1 } });
    mockedWalletFindOne.mockReturnValue({
        lean: jest.fn().mockResolvedValue({ smartAlertSlots: 2 }),
    });
    mockedUserWalletFindOne.mockReturnValue({
        lean: jest.fn().mockResolvedValue({ smartAlertSlots: 2, monthlyFreeAlertsUsed: 0 }),
    });
    mockedSmartAlertModel.countDocuments.mockResolvedValue(0);
    mockedSmartAlertModel.create.mockImplementation(async (payload: Record<string, unknown>) => ({
        ...payload,
        save: jest.fn(),
    }));
    mockedResolveMasterDataIds.mockResolvedValue({});
    mockedNormalizeCoordinates.mockReturnValue(undefined);
    mockedNormalizeLocation.mockResolvedValue({
        locationId: new mongoose.Types.ObjectId(),
        display: 'Hyderabad',
        coordinates: { type: 'Point', coordinates: [78.4867, 17.385] },
    });
});

describe('SmartAlertMutationService', () => {
    it('does not spend or grant a slot for zero free allowance and no paid credits', async () => {
        mockFindDefault.mockResolvedValueOnce({ limits: { smartAlerts: 0 } });
        await expect(createSmartAlertMutation(phoneAlert('No slots'))).rejects.toMatchObject({ statusCode: 403 });
        expect(mockedConsumeCredit).not.toHaveBeenCalled();
        expect(mockedIncrementMonthlyUsage).not.toHaveBeenCalled();
        expect(mockedSmartAlertModel.create).not.toHaveBeenCalled();
    });

    it('consumes a wallet slot when creating beyond the monthly plan limit', async () => {
        mockedUserWalletFindOne.mockReturnValue({
            lean: jest.fn().mockResolvedValue({ smartAlertSlots: 3, monthlyFreeAlertsUsed: 1 }),
        });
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
        expect(alert).toBeDefined();
    });

    it('throws 403 AppError when monthly plan limit is reached and no active paid slots are available', async () => {
        mockedUserWalletFindOne.mockReturnValue({
            lean: jest.fn().mockResolvedValue({ smartAlertSlots: 2, monthlyFreeAlertsUsed: 1 }),
        });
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
        expect(mockedIncrementMonthlyUsage).toHaveBeenCalledWith(expect.objectContaining({ limit: 7 }));
    });

    it('grants baseline 2 free smart alerts to free users without active plans and increments monthly usage', async () => {
        mockFindDefault.mockResolvedValue({ limits: { smartAlerts: 2 } });
        mockedUserWalletFindOne.mockReturnValue({
            lean: jest.fn().mockResolvedValue({ monthlyFreeAlertsUsed: 0 }),
        });

        const alert = await createSmartAlertMutation(phoneAlert('Free alert'));

        expect(mockedConsumeCredit).not.toHaveBeenCalled();
        // P0-6: monthly usage increments funnel through the entitlements-owned
        // write API (transactional — the old no-session UserWallet.updateOne is gone).
        expect(mockedIncrementMonthlyUsage).toHaveBeenCalledWith(
            expect.objectContaining({ field: 'monthlyFreeAlertsUsed', amount: 1, limit: 2 })
        );
        expect(mockedSmartAlertModel.create).toHaveBeenCalled();
        expect(alert).toBeDefined();
    });
});

