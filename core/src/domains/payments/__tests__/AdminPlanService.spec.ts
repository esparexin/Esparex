import { adminUpdatePlan } from '../application/AdminPlanService';

const mockWrite = jest.fn();
const mockPromote = jest.fn();
const mockFind = jest.fn();
const session = { startTransaction: jest.fn(), commitTransaction: jest.fn(), abortTransaction: jest.fn(), endSession: jest.fn() };
jest.mock('../../../models/Plan', () => ({
    findByIdAndUpdate: (...args: unknown[]) => mockWrite(...args),
    updateOne: (...args: unknown[]) => mockPromote(...args),
}));
jest.mock('../../../models/UserPlan', () => ({}));
jest.mock('../application/planQueryHelpers', () => ({ findPlanByIdOrCode: () => mockFind() }));
jest.mock('../../../config/db', () => ({ getUserConnection: () => ({ startSession: async () => session }) }));

describe('Admin plan persistence boundary', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockFind.mockResolvedValue({ _id: 'plan', type: 'FREE_DEFAULT', isDefault: false });
    });

    it('writes only supplied contract fields and derives status on the server', async () => {
        await adminUpdatePlan('plan', { active: false, limits: { maxAds: 0, unknown: 2 },
            isSystemPlan: true, createdByAdmin: 'client', status: 'ACTIVE', 'limits.maxParts': 8 });
        expect(mockWrite).toHaveBeenCalledWith('plan', {
            $set: { active: false, status: 'INACTIVE', 'limits.maxAds': 0 },
        }, { returnDocument: 'after' });
    });

    it('rejects malformed nested values before writing', async () => {
        await expect(adminUpdatePlan('plan', { limits: { smartAlerts: null } })).rejects.toThrow();
        expect(mockWrite).not.toHaveBeenCalled();
    });

    it('retains pack updates and protects the active default', async () => {
        mockFind.mockResolvedValueOnce({ _id: 'pack', type: 'AD_PACK' });
        await adminUpdatePlan('pack', { credits: 2, limits: { maxAds: 1 } });
        expect(mockWrite.mock.calls[0][1]).toEqual({ $set: { credits: 2, limits: { maxAds: 1 } } });
        mockFind.mockResolvedValueOnce({ isDefault: true });
        await expect(adminUpdatePlan('plan', { active: false })).rejects.toThrow(/cannot be deactivated/);
        expect(mockWrite).toHaveBeenCalledTimes(1);
    });

    it('keeps promotion atomic and aborts on persistence failure', async () => {
        mockWrite.mockRejectedValueOnce(new Error('write failed'));
        await expect(adminUpdatePlan('plan', { isDefault: true, limits: { maxServices: 0 } })).rejects.toThrow('write failed');
        expect(mockWrite).toHaveBeenCalledWith('plan', {
            $set: { isDefault: true, 'limits.maxServices': 0, active: true, isSystemPlan: true },
        }, { session, returnDocument: 'after' });
        expect(session.abortTransaction).toHaveBeenCalledTimes(1);
        expect(session.commitTransaction).not.toHaveBeenCalled();
        expect(session.endSession).toHaveBeenCalledTimes(1);
    });
});
