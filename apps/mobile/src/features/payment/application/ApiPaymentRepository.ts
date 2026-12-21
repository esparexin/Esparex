import { base } from '@esparex/design-tokens';
import RazorpayCheckout from 'react-native-razorpay';
import * as SecureStore from 'expo-secure-store';
import { randomUUID } from 'expo-crypto';
import { Plan, CreditWalletSummaryPayload, PurchaseIntent, reservedOrderSchema } from '@esparex/contracts';
import { apiClient } from '../../../infrastructure/api/apiClient';
import { PaymentOrder, PendingPurchase, pendingPurchaseSchema } from '../domain/PaymentOrder';
import { WalletSummary } from '../domain/WalletSummary';
import { PaymentTransaction } from '../domain/PaymentTransaction';
import { IPaymentRepository, VerifyPaymentInput, PaymentSuccessResult } from './IPaymentRepository';
import { CreatePaymentOrderMapper } from './mappers/CreatePaymentOrderMapper';

export class ApiPaymentRepository implements IPaymentRepository {
  async getPlans(): Promise<Plan[]> {
    const response = await apiClient.get<{ data: Plan[] }>('/payments/plans');
    const resData = response.data;
    if (Array.isArray(resData)) return resData;
    return resData?.data || [];
  }

  newReference() {
    return randomUUID();
  }

  private purchaseKey(userId: string) {
    return `payment.pending.${userId}`;
  }

  async loadPurchase(userId: string) {
    const value = await SecureStore.getItemAsync(this.purchaseKey(userId));
    return value === null ? null : pendingPurchaseSchema.parse(JSON.parse(value));
  }

  async savePurchase(userId: string, purchase: PendingPurchase) {
    await SecureStore.setItemAsync(this.purchaseKey(userId), JSON.stringify(pendingPurchaseSchema.parse(purchase)));
  }

  async clearPurchase(userId: string) {
    await SecureStore.deleteItemAsync(this.purchaseKey(userId));
  }

  async createPaymentOrder(planId: string, purchase: PurchaseIntent): Promise<PaymentOrder> {
    const payload = CreatePaymentOrderMapper.toPayload(planId, purchase);
    const response = await apiClient.post<{ data: unknown }>('/payments/orders', payload);
    return reservedOrderSchema.parse(response.data.data);
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<void> {
    await apiClient.post('/payments/verify', {
      razorpay_payment_id: input.razorpayPaymentId,
      razorpay_order_id: input.razorpayOrderId,
      razorpay_signature: input.razorpaySignature,
    });
  }

  async openNativeCheckout(order: PaymentOrder): Promise<PaymentSuccessResult> {
    if (!RazorpayCheckout || typeof RazorpayCheckout.open !== 'function') {
      throw new Error('Native payment gateway is not available on this device platform. Please use Web or supported build.');
    }

    const options = {
      description: 'Ad Credits Package',
      currency: order.currency,
      key: order.keyId,
      amount: Math.round(order.amount * 100),
      name: 'Esparex',
      order_id: order.orderId,
      prefill: {
        email: order.userEmail || '',
        contact: order.userPhone || '',
        name: order.userName || 'Esparex User',
      },
      theme: { color: base.brand[500] },
    };

    const result = await RazorpayCheckout.open(options);
    const { razorpay_order_id, razorpay_signature } = result;
    if (!razorpay_order_id || !razorpay_signature) throw new Error('Incomplete gateway result');
    return { ...result, razorpay_order_id, razorpay_signature };
  }

  async getWalletSummary(): Promise<WalletSummary> {
    const response = await apiClient.get<{ data: CreditWalletSummaryPayload | WalletSummary }>('/payments/credits/wallet');
    const data = response.data?.data;
    if (!data) {
      return {
        adCredits: 0,
        spotlightCredits: 0,
        smartAlertSlots: 0,
      };
    }

    const payload = data as Partial<CreditWalletSummaryPayload & WalletSummary>;
    const adCredits = typeof payload.totalRemaining === 'number'
      ? payload.totalRemaining
      : typeof payload.adCredits === 'number'
      ? payload.adCredits
      : ((payload.monthlyFree?.remaining ?? 0) + (payload.purchased?.balance ?? 0));

    return {
      adCredits,
      spotlightCredits: payload.spotlightCredits ?? 0,
      smartAlertSlots: payload.smartAlertSlots ?? 0,
    };
  }

  async getTransactionHistory(): Promise<PaymentTransaction[]> {
    const response = await apiClient.get<{ data: PaymentTransaction[] }>('/payments/history');
    const resData = response.data;
    if (Array.isArray(resData)) return resData;
    return resData?.data || [];
  }
}

