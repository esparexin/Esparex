import { expireSmartAlerts } from '../../domains/notifications/application/SmartAlertService';
import SmartAlert from '../../models/SmartAlert';
import AdminLog from '../../models/AdminLog';
import { buildSmartAlertQuery } from '../../domains/notifications/application/SmartAlertMatchUtils';
import { findMatchingGeoAlerts } from '../../domains/notifications/application/SmartAlertMatching';
import { getCache } from '../../utils/redisCache';

jest.mock('../../utils/redisCache', () => ({ getCache: jest.fn(), setCache: jest.fn() }));
jest.mock('../../composition/listings', () => ({ getListingRepository: jest.fn() }));

jest.mock('../../models/SmartAlert', () => ({
    db: { transaction: jest.fn(callback => callback({})) },
    find: jest.fn(), updateMany: jest.fn(),
}));
jest.mock('../../models/AdminLog', () => ({ insertMany: jest.fn() }));
jest.mock('../../domains/notifications/application/NotificationService', () => ({}));

describe('Smart Alert deadline', () => {
    const now = new Date('2026-01-01T12:00:00Z');
    beforeEach(() => { jest.useFakeTimers().setSystemTime(now); });
    afterEach(() => { jest.useRealTimers(); });

    it('retains history and reports only committed expiry transitions', async () => {
        const records = [{ _id: 'alert', userId: 'owner', expiresAt: now }];
        const query = {
            select: jest.fn().mockReturnThis(), sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(), session: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValueOnce(records).mockResolvedValueOnce(records).mockResolvedValue([]),
        };
        jest.mocked(SmartAlert.find).mockImplementation(jest.fn().mockReturnValue(query));
        jest.mocked(SmartAlert.updateMany).mockImplementation(jest.fn()
            .mockResolvedValueOnce({ modifiedCount: 0 }).mockResolvedValueOnce({ modifiedCount: 1 }));
        await expect(expireSmartAlerts()).rejects.toThrow('expiry batch changed');
        expect(AdminLog.insertMany).not.toHaveBeenCalled();
        await expect(expireSmartAlerts()).resolves.toEqual(records);
        await expect(expireSmartAlerts()).resolves.toEqual([]);
        expect(SmartAlert.updateMany).toHaveBeenCalledWith(
            { isActive: true, expiresAt: { $lte: now }, _id: { $in: ['alert'] } },
            {
                $set: { isActive: false, status: 'expired', expiredAt: now },
                $push: { timeline: expect.objectContaining({ status: 'expired', timestamp: now }) },
            },
            { session: query.session.mock.calls[0][0] },
        );
        expect(AdminLog.insertMany).toHaveBeenCalledTimes(1);
    });

    it('excludes due records before the scheduler runs and keeps undated alerts', () => {
        expect(buildSmartAlertQuery({})).toMatchObject({
            isActive: true,
            $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        });
    });

    it('rechecks cached deadlines, including serialized dates at the exact boundary', async () => {
        jest.mocked(getCache).mockResolvedValue([
            { name: 'Due', expiresAt: now.toISOString() },
            { name: 'Later', expiresAt: new Date(now.getTime() + 1).toISOString() },
            { name: 'Undated' },
        ]);
        const alerts = await findMatchingGeoAlerts([73, 18], {});
        expect(alerts.map(alert => alert.name)).toEqual(['Later', 'Undated']);
    });
});
