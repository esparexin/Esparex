import * as SecureStore from 'expo-secure-store';
import { apiClient } from '../../../../infrastructure/api/apiClient';
import { ApiPaymentRepository } from '../ApiPaymentRepository';
jest.mock('../../../../infrastructure/api/apiClient', () => ({
  apiClient: { post: jest.fn(), get: jest.fn() },
}));

describe('ApiPaymentRepository', () => {
  const reference = 'bd877120-d9cb-42ca-9f14-4357fd8ea67f';
  const userId = '64a1f2e3b4c5d6e7f8a9b000';
  const planId = '64a1f2e3b4c5d6e7f8a9b001';
  const order = { transactionId: '64a1f2e3b4c5d6e7f8a9b002', orderId: 'ord_123', keyId: 'key',
    amount: 499, currency: 'INR', reference, status: 'INITIATED' as const };

  it('restores a scoped checkout from secure storage after restart', async () => {
    const purchase = { userId, reference, planId, amount: order.amount, currency: order.currency,
      checkout: { transactionId: order.transactionId, orderId: order.orderId } };
    await new ApiPaymentRepository().savePurchase(userId, purchase);
    const [key, stored] = jest.mocked(SecureStore.setItemAsync).mock.calls[0];
    expect(key).toContain(userId);
    jest.mocked(SecureStore.getItemAsync).mockResolvedValueOnce(stored);
    await expect(new ApiPaymentRepository().loadPurchase(userId)).resolves.toEqual(purchase);
    expect(SecureStore.getItemAsync).toHaveBeenCalledWith(key);
  });

  it('propagates verify 404 through the HTTP repository', async () => {
    const notFound = { response: { status: 404 } };
    jest.mocked(apiClient.post).mockRejectedValueOnce(notFound);
    await expect(new ApiPaymentRepository().verifyPayment({
      razorpayOrderId: order.orderId, razorpayPaymentId: 'pay_123', razorpaySignature: 'sig_123',
    })).rejects.toBe(notFound);
  });

  it('validates the order response and sends the saved intent', async () => {
    const intent = { userId, reference, amount: order.amount, currency: order.currency };
    const repository = new ApiPaymentRepository();
    jest.mocked(apiClient.post).mockResolvedValueOnce({ data: { data: order } })
      .mockResolvedValueOnce({ data: { data: { ...order, transactionId: undefined } } });
    await expect(repository.createPaymentOrder(planId, intent)).resolves.toEqual(order);
    expect(apiClient.post).toHaveBeenCalledWith('/payments/orders', { planId, purchase: intent });
    await expect(repository.createPaymentOrder(planId, intent)).rejects.toThrow();
  });
});
