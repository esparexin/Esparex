import { apiClient } from '../../../../infrastructure/api/apiClient';
import { ApiPaymentRepository } from '../ApiPaymentRepository';
import { PaymentService } from '../PaymentService';
import { IPaymentRepository } from '../IPaymentRepository';

jest.mock('../../../../infrastructure/api/apiClient', () => ({
  apiClient: { post: jest.fn(), get: jest.fn() },
}));

describe('PaymentService', () => {
  let mockRepository: jest.Mocked<IPaymentRepository>;
  let service: PaymentService;

  beforeEach(() => {
    mockRepository = {
      getPlans: jest.fn(),
      loadPurchase: jest.fn(),
      savePurchase: jest.fn(),
      clearPurchase: jest.fn(),
      newReference: jest.fn(() => reference),
      createPaymentOrder: jest.fn(),
      verifyPayment: jest.fn(),
      openNativeCheckout: jest.fn(),
      getWalletSummary: jest.fn(),
      getTransactionHistory: jest.fn(),
    };
    service = new PaymentService(mockRepository);
  });

  it('delegates getPlans to repository', async () => {
    mockRepository.getPlans.mockResolvedValue([]);
    const plans = await service.getPlans();
    expect(plans).toEqual([]);
    expect(mockRepository.getPlans).toHaveBeenCalled();
  });

  it('delegates createPaymentOrder to repository', async () => {
    const intent = { reference, userId, amount: plan.price, currency: plan.currency };
    mockRepository.createPaymentOrder.mockResolvedValue(order);

    await buy();
    expect(mockRepository.createPaymentOrder).toHaveBeenCalledWith(planId, intent);
  });

  it('delegates getWalletSummary to repository', async () => {
    const wallet = { adCredits: 5, spotlightCredits: 1, smartAlertSlots: 3 };
    mockRepository.getWalletSummary.mockResolvedValue(wallet);

    const result = await service.getWalletSummary();
    expect(result).toEqual(wallet);
    expect(mockRepository.getWalletSummary).toHaveBeenCalled();
  });

  it('delegates getTransactionHistory to repository', async () => {
    mockRepository.getTransactionHistory.mockResolvedValue([]);

    const result = await service.getTransactionHistory();
    expect(result).toEqual([]);
    expect(mockRepository.getTransactionHistory).toHaveBeenCalled();
  });

  const reference = 'bd877120-d9cb-42ca-9f14-4357fd8ea67f';
  const userId = '64a1f2e3b4c5d6e7f8a9b000';
  const planId = '64a1f2e3b4c5d6e7f8a9b001';
  const plan = { id: planId, price: 499, currency: 'INR' };
  const order = { transactionId: '64a1f2e3b4c5d6e7f8a9b002', orderId: 'ord_123', keyId: 'key',
    amount: 499, currency: 'INR', reference, status: 'INITIATED' as const };
  const row = { id: order.transactionId, userId, planId, gatewayOrderId: order.orderId,
    gatewayPaymentId: 'pay_123', amount: 499, currency: 'INR', status: 'SUCCESS' as const,
    applied: true, createdAt: new Date().toISOString() };
  const buy = () => service.processCheckout(userId, plan);

  beforeEach(() => {
    mockRepository.createPaymentOrder.mockResolvedValue(order);
    mockRepository.openNativeCheckout.mockResolvedValue({
      razorpay_payment_id: 'pay_123', razorpay_order_id: order.orderId, razorpay_signature: 'sig_123',
    });
    mockRepository.getTransactionHistory.mockResolvedValue([row]);
    mockRepository.savePurchase.mockImplementation(async (_, purchase) => {
      mockRepository.loadPurchase.mockResolvedValue(purchase);
    });
    mockRepository.clearPurchase.mockImplementation(async () => {
      mockRepository.loadPurchase.mockResolvedValue(null);
    });
  });

  it('persists intent before ordering and verifies before confirming the exact payment', async () => {
    await expect(buy()).resolves.toBe('SUCCESS');
    expect(mockRepository.savePurchase.mock.invocationCallOrder[0])
      .toBeLessThan(mockRepository.createPaymentOrder.mock.invocationCallOrder[0]);
    expect(mockRepository.openNativeCheckout).toHaveBeenCalledWith(order);
    expect(mockRepository.verifyPayment).toHaveBeenCalledWith({
      razorpayPaymentId: 'pay_123', razorpayOrderId: order.orderId, razorpaySignature: 'sig_123',
    });
    expect(mockRepository.clearPurchase).toHaveBeenCalledWith(userId);
  });

  it.each([404, 500, 409, 'timeout'])('retains an unconfirmed purchase after verify %s', async code => {
    mockRepository.verifyPayment.mockRejectedValue({ response: { status: code } });
    mockRepository.getTransactionHistory.mockResolvedValue([]);
    await expect(buy()).resolves.toBe('PENDING');
    expect(mockRepository.clearPurchase).not.toHaveBeenCalled();
  });

  it.each([{ applied: false }, { id: 'other' }, { gatewayOrderId: 'other' },
    { gatewayPaymentId: 'other' }, { planId: 'other' }, { userId: 'other' }])(
    'does not accept a queued verification or unrelated history %j', async patch => {
      mockRepository.getTransactionHistory.mockResolvedValue([{ ...row, ...patch }]);
      await expect(buy()).resolves.toBe('PENDING');
    });

  it('recovers delayed application on restart without another checkout', async () => {
    mockRepository.getTransactionHistory.mockResolvedValueOnce([{ ...row, status: 'INITIATED', applied: false }]);
    await expect(buy()).resolves.toBe('PENDING');
    service = new PaymentService(mockRepository);
    await expect(service.processCheckout(userId)).resolves.toBe('SUCCESS');
    expect(mockRepository.createPaymentOrder).toHaveBeenCalledTimes(1);
    expect(mockRepository.openNativeCheckout).toHaveBeenCalledTimes(1);
    expect(mockRepository.verifyPayment).toHaveBeenCalledTimes(1);
  });

  it.each(['FAILED','CANCELLED'] as const)('distinguishes confirmed %s from SDK errors', async status => {
    mockRepository.openNativeCheckout.mockRejectedValue(new Error('cancelled'));
    mockRepository.getTransactionHistory.mockResolvedValueOnce([]).mockResolvedValue([{ ...row, status, applied: false }]);
    await expect(buy()).resolves.toBe('PENDING');
    await expect(buy()).resolves.toBe(status);
    expect(mockRepository.openNativeCheckout).toHaveBeenCalledTimes(1);
    expect(mockRepository.verifyPayment).not.toHaveBeenCalled();
  });

  it('serializes taps across different plans', async () => {
    await expect(Promise.all([buy(), service.processCheckout(userId, { ...plan, id: userId })]))
      .resolves.toEqual(['SUCCESS', 'PENDING']);
    expect(mockRepository.createPaymentOrder).toHaveBeenCalledTimes(1);
    expect(mockRepository.openNativeCheckout).toHaveBeenCalledTimes(1);
  });

  it('fails closed on storage failure', async () => {
    mockRepository.savePurchase.mockRejectedValue(new Error('storage unavailable'));
    await buy().catch(() => undefined);
    expect(mockRepository.createPaymentOrder).not.toHaveBeenCalled();
  });

  it('reuses the saved reference after a lost zero-cost response and checks application', async () => {
    mockRepository.createPaymentOrder.mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValue({ ...order, amount: 0, status: 'SUCCESS' });
    mockRepository.getTransactionHistory.mockResolvedValueOnce([{ ...row, amount: 0, applied: false }])
      .mockResolvedValue([{ ...row, amount: 0 }]);
    await expect(service.processCheckout(userId, { ...plan, price: 0 })).resolves.toBe('PENDING');
    service = new PaymentService(mockRepository);
    await expect(service.processCheckout(userId)).resolves.toBe('PENDING');
    await expect(service.processCheckout(userId)).resolves.toBe('SUCCESS');
    expect(mockRepository.createPaymentOrder.mock.calls[0]).toEqual(mockRepository.createPaymentOrder.mock.calls[1]);
    expect(mockRepository.openNativeCheckout).not.toHaveBeenCalled();
    expect(mockRepository.verifyPayment).not.toHaveBeenCalled();
  });

  it('recovers a lost paid order response before allowing the first SDK launch', async () => {
    mockRepository.createPaymentOrder.mockRejectedValueOnce(new Error('timeout'));
    mockRepository.getTransactionHistory.mockResolvedValueOnce([
      { ...row, status: 'INITIATED', applied: false, gatewayPaymentId: undefined },
    ]);
    await expect(buy()).resolves.toBe('PENDING');
    service = new PaymentService(mockRepository);
    await expect(service.processCheckout(userId, undefined, true)).resolves.toBe('PENDING');
    expect(mockRepository.openNativeCheckout).not.toHaveBeenCalled();
    await expect(service.processCheckout(userId)).resolves.toBe('SUCCESS');
    expect(mockRepository.createPaymentOrder.mock.calls[0]).toEqual(mockRepository.createPaymentOrder.mock.calls[1]);
    expect(mockRepository.openNativeCheckout).toHaveBeenCalledTimes(1);
  });

  it('does not open checkout again after an unavailable history service', async () => {
    mockRepository.getTransactionHistory.mockRejectedValueOnce(new Error('offline'));
    await expect(buy()).resolves.toBe('PENDING');
    await expect(buy()).resolves.toBe('SUCCESS');
    expect(mockRepository.openNativeCheckout).toHaveBeenCalledTimes(1);
  });

  it('never forwards a gateway result from a different order', async () => {
    mockRepository.openNativeCheckout.mockResolvedValueOnce({
      razorpay_payment_id: 'pay_other', razorpay_order_id: 'other', razorpay_signature: 'sig_other',
    });
    await expect(buy()).resolves.toBe('PENDING');
    expect(mockRepository.verifyPayment).not.toHaveBeenCalled();
    expect(mockRepository.clearPurchase).not.toHaveBeenCalled();
  });

  it('propagates verify 404 through the HTTP repository', async () => {
    const notFound = { response: { status: 404 } };
    jest.mocked(apiClient.post).mockRejectedValueOnce(notFound);
    await expect(new ApiPaymentRepository().verifyPayment({
      razorpayOrderId: order.orderId, razorpayPaymentId: row.gatewayPaymentId, razorpaySignature: 'sig_123',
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
