import { Plan, PurchaseIntent } from '@esparex/contracts';
import { PaymentOrder, PendingPurchase } from '../domain/PaymentOrder';
import { WalletSummary } from '../domain/WalletSummary';
import { PaymentTransaction } from '../domain/PaymentTransaction';

export interface VerifyPaymentInput {
  razorpayPaymentId: string;
  razorpayOrderId: string;
  razorpaySignature: string;
}

export interface PaymentSuccessResult {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface IPaymentRepository {
  getPlans(): Promise<Plan[]>;
  newReference(): string;
  loadPurchase(userId: string): Promise<PendingPurchase | null>;
  savePurchase(userId: string, purchase: PendingPurchase): Promise<void>;
  clearPurchase(userId: string): Promise<void>;
  createPaymentOrder(planId: string, purchase: PurchaseIntent): Promise<PaymentOrder>;
  verifyPayment(input: VerifyPaymentInput): Promise<void>;
  openNativeCheckout(order: PaymentOrder): Promise<PaymentSuccessResult>;
  getWalletSummary(): Promise<WalletSummary>;
  getTransactionHistory(): Promise<PaymentTransaction[]>;
}
