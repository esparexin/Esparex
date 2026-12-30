import { requireObjectId } from '../../../utils/idUtils';
import type { ClientSession } from 'mongoose';
import { credit, debit } from '../application/WalletService';
import { adjustWalletCredits } from '../../entitlements/application/EntitlementWalletWriter';
import { FEFOEntitlementConsumptionEngine } from '../../entitlements/application/FEFOEntitlementConsumptionEngine';
import Entitlement from '../../../models/Entitlement';
import Transaction from '../../../models/Transaction';
import UserWallet from '../../../models/UserWallet';

jest.mock('../../../models/Entitlement', () => ({ create: jest.fn() }));
jest.mock('../../../models/Transaction', () => ({ create: jest.fn().mockResolvedValue([{}]) }));
jest.mock('../../../models/UserWallet', () => ({ findOne: jest.fn() }));
jest.mock('../../entitlements/application/FEFOEntitlementConsumptionEngine', () => ({
    FEFOEntitlementConsumptionEngine: { consumeFEFO: jest.fn().mockResolvedValue({ success: true }) },
}));
jest.mock('../../entitlements/application/EntitlementWalletWriter', () => ({
    withWalletTransaction: (session: ClientSession, run: (s: ClientSession) => unknown) => run(session),
    adjustWalletCredits: jest.fn(),
}));

const session = {} as ClientSession;
const amount = { adCredits: 1, spotlightCredits: 2, boostCredits: 3, smartAlertSlots: 4 };
const pools = ['AD_POSTING', 'SPOTLIGHT_CAT', 'PUSH_TO_TOP', 'SMART_ALERT_SLOT'];
const operation = { userId: '123456789012345678901234', amount, reason: 'test', session };

beforeEach(() => {
    jest.clearAllMocks();
    (UserWallet.findOne as jest.Mock).mockReturnValue({ ...amount, session: jest.fn() });
});

it('grants each pool in order and records the adjustment in the caller session', async () => {
    const transactionId = '123456789012345678901235';
    await credit({ ...operation, metadata: { transactionId } });
    expect(Entitlement.create).toHaveBeenCalledTimes(4);
    pools.forEach((type, i) => {
        expect(Entitlement.create).toHaveBeenNthCalledWith(i + 1, [
            expect.objectContaining({ type, sourceId: requireObjectId(transactionId), quantity: i + 1, remaining: i + 1 }),
        ], { session });
    });
    expect(adjustWalletCredits).toHaveBeenCalledWith(expect.objectContaining({ delta: amount, session }));
    expect(Transaction.create).toHaveBeenCalledWith([expect.objectContaining({
        amount: 0, metadata: { operation: 'credit', adjustment: amount, transactionId },
    })], { session });
});

it('debits the matching pools in grant order through FEFO', async () => {
    await debit(operation);
    expect(adjustWalletCredits).toHaveBeenCalledWith(expect.objectContaining({
        delta: { adCredits: -1, spotlightCredits: -2, boostCredits: -3, smartAlertSlots: -4 }, session,
    }));
    pools.forEach((type, i) => {
        expect(FEFOEntitlementConsumptionEngine.consumeFEFO).toHaveBeenNthCalledWith(i + 1,
            expect.objectContaining({ type, amount: i + 1, session }));
    });
});

it('checks every balance before the first write', async () => {
    await expect(debit({ ...operation, amount: { ...amount, smartAlertSlots: 5 } }))
        .rejects.toThrow('Insufficient Smart Alert Slots.');
    expect(adjustWalletCredits).not.toHaveBeenCalled();
    expect(FEFOEntitlementConsumptionEngine.consumeFEFO).not.toHaveBeenCalled();
    expect(Transaction.create).not.toHaveBeenCalled();
});

it('rejects an unmatched purchased debit inside the transaction', async () => {
    jest.mocked(FEFOEntitlementConsumptionEngine.consumeFEFO).mockResolvedValueOnce({
        success: false, consumedTotal: 0, packsAffected: [],
    });
    await expect(debit(operation)).rejects.toThrow('Purchased credits unavailable');
    expect(Transaction.create).not.toHaveBeenCalled();
});
