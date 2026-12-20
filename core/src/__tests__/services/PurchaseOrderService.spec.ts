import { findPurchase, reservePurchase, resolvePurchase } from '../../domains/payments/application/PurchaseOrderService';
import Transaction, { type ITransaction } from '../../models/Transaction';
import { getRazorpayClient } from '../../config/razorpay';
import { processSuccessfulPayment } from '../../domains/payments/application/PaymentProcessingService';

jest.mock('../../config/razorpay', () => ({
    getRazorpayClient: jest.fn(),
    buildMockOrder: () => ({ id: 'order_zero' })
}));
jest.mock('../../domains/payments/application/PaymentProcessingService', () => ({
    processSuccessfulPayment: jest.fn()
}));
const mockRows = new Map<string, ITransaction>();
jest.mock('../../models/Transaction', () => Object.assign(
    jest.fn(fields => ({
        ...fields,
        save: async function (this: ITransaction, options: { w: string }) {
            expect(options.w).toBe('majority');
            const key = String(this._id);
            if (mockRows.has(key)) throw Object.assign(new Error('duplicate'), { code: 11000 });
            mockRows.set(key, this);
        }
    })),
    {
        findById: (id: string) => ({ readConcern: async () => mockRows.get(id) }),
        findOneAndUpdate: jest.fn()
    }
));

const intent = { reference: 'bd877120-d9cb-42ca-9f14-4357fd8ea67f',
    userId: '64a1f2e3b4c5d6e7f8a9b000', amount: 99, currency: 'INR' };
const planId = '64a1f2e3b4c5d6e7f8a9b001';
const payload = { userId: intent.userId, planId, amount: intent.amount, currency: intent.currency,
    paymentGateway: 'razorpay', applied: false, status: 'INITIATED' as const };
const orders = { create: jest.fn(), all: jest.fn() };

beforeEach(() => {
    mockRows.clear();
    jest.clearAllMocks();
    (getRazorpayClient as jest.Mock).mockResolvedValue({ orders });
    orders.create.mockImplementation(async fields => ({ ...fields, id: 'order_paid' }));
    (Transaction.findOneAndUpdate as jest.Mock).mockImplementation(async ({ _id }, { $set }) =>
        Object.assign(mockRows.get(_id) ?? {}, $set));
});

it('only the insertion winner creates a gateway order, even with concurrent requests', async () => {
    const attempts = await Promise.all(Array.from({ length: 8 }, async () => {
        const tx = await reservePurchase(intent, payload);
        return tx && resolvePurchase(tx, true);
    }));
    expect(attempts.filter(Boolean)).toHaveLength(1);
    expect(mockRows.size).toBe(1);
    expect(orders.create).toHaveBeenCalledTimes(1);
    expect(await findPurchase({ ...intent, userId: planId }, planId)).toBe('conflict');
    expect(await findPurchase(intent, intent.userId)).toBe('conflict');
    expect(await findPurchase({ ...intent, amount: 0 }, planId)).toBe('conflict');
    expect(await findPurchase({ ...intent, currency: 'USD' }, planId)).toBe('conflict');
    jest.useFakeTimers();
    try {
        jest.advanceTimersByTime(120_000);
        const replay = await findPurchase(intent, planId);
        if (!replay || replay === 'conflict') throw new Error('Lost purchase');
        expect((await resolvePurchase(replay, false))?.gatewayOrderId).toBe('order_paid');
        expect(orders.create).toHaveBeenCalledTimes(1);
    } finally {
        jest.useRealTimers();
    }
});

it('recovers a missing gateway link by exact receipt after persistence failure', async () => {
    const tx = await reservePurchase(intent, payload);
    if (!tx) throw new Error('Missing reservation');
    (Transaction.findOneAndUpdate as jest.Mock).mockRejectedValueOnce(new Error('write failed'));
    await expect(resolvePurchase(tx, true)).rejects.toThrow('write failed');
    const order = { ...orders.create.mock.calls[0][0], id: 'order_paid' };
    orders.all.mockResolvedValueOnce({ items: [] }).mockResolvedValueOnce({ items: [{ ...order, amount: 1 }] })
        .mockResolvedValueOnce({ items: [order] });
    expect(await resolvePurchase(tx, false)).toBeNull();
    expect(await resolvePurchase(tx, false)).toBeNull();
    expect((await resolvePurchase(tx, false))?.gatewayOrderId).toBe(order.id);
    expect(orders.create).toHaveBeenCalledTimes(1);
});

it('does not repeat zero-cost fulfillment after a lost success response', async () => {
    const tx = await reservePurchase({ ...intent, amount: 0 }, { ...payload, paymentGateway: 'mock', amount: 0 });
    if (!tx) throw new Error('Missing reservation');
    (processSuccessfulPayment as jest.Mock).mockImplementationOnce(async () => {
        tx.applied = true;
        tx.status = 'SUCCESS';
    });
    await resolvePurchase(tx, true);
    expect((await resolvePurchase(tx, false))?.applied).toBe(true);
    expect(processSuccessfulPayment).toHaveBeenCalledTimes(1);
    expect(orders.create).not.toHaveBeenCalled();
});
