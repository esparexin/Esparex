import { PAYMENT_STATUS, type Plan, type PurchaseIntent } from '@esparex/contracts';
import { PendingPurchase } from '../domain/PaymentOrder';
import { WalletSummary } from '../domain/WalletSummary';
import { PaymentTransaction, paymentState } from '../domain/PaymentTransaction';
import { IPaymentRepository } from './IPaymentRepository';

type CheckoutPlan = Pick<Plan, 'id' | 'price' | 'currency'>;
type CheckoutState = ReturnType<typeof paymentState> | 'idle';

export class PaymentService {
  constructor(private readonly paymentRepository: IPaymentRepository) {}

  async getPlans(): Promise<Plan[]> {
    return this.paymentRepository.getPlans();
  }

  private active?: { userId: string; planId?: string; result: Promise<CheckoutState> };

  processCheckout(userId: string, plan?: CheckoutPlan, resume = false): Promise<CheckoutState> {
    if (this.active) {
      const samePurchase = this.active.userId === userId && this.active.planId === plan?.id;
      return samePurchase ? this.active.result : Promise.resolve(PAYMENT_STATUS.PENDING);
    }
    const result = this.checkout(userId, plan, resume).finally(() => { this.active = undefined; });
    this.active = { userId, planId: plan?.id, result };
    return result;
  }

  private async checkout(userId: string, plan?: CheckoutPlan, resume = false): Promise<CheckoutState> {
    const saved = await this.paymentRepository.loadPurchase(userId);
    if (!saved && !plan) return 'idle';
    if (saved && plan && saved.planId !== plan.id) return PAYMENT_STATUS.PENDING;
    let pending = saved;
    if (!pending && plan) {
      pending = { userId, reference: this.paymentRepository.newReference(),
        planId: plan.id, amount: plan.price, currency: plan.currency };
      await this.paymentRepository.savePurchase(userId, pending);
    }
    if (!pending || pending.userId !== userId) throw new Error('Cannot identify this purchase');
    if (pending.checkout) return this.confirm(pending);
    // Do not launch native checkout from a background lifecycle callback.
    if (resume) return PAYMENT_STATUS.PENDING;
    const { planId, reference, amount, currency } = pending;
    const intent: PurchaseIntent = { userId, reference, amount, currency };
    try {
      const order = await this.paymentRepository.createPaymentOrder(planId, intent);
      if (order.reference !== reference || order.amount !== amount || order.currency !== currency) {
        return PAYMENT_STATUS.PENDING;
      }
      const { transactionId, orderId } = order;
      const checkout = { transactionId, orderId };
      const tracked = { ...pending, checkout };
      if (amount > 0 && order.status === PAYMENT_STATUS.INITIATED) {
        if (!order.keyId) return PAYMENT_STATUS.PENDING;
        if (saved) {
          const entry = await this.lookup(tracked);
          if (!entry) return PAYMENT_STATUS.PENDING;
          if (entry.status !== PAYMENT_STATUS.INITIATED || entry.applied !== false || entry.gatewayPaymentId) {
            return this.finish(tracked, entry);
          }
        }
        await this.paymentRepository.savePurchase(userId, tracked);
        try {
          const result = await this.paymentRepository.openNativeCheckout(order);
          if (result.razorpay_order_id !== orderId || !result.razorpay_payment_id) return PAYMENT_STATUS.PENDING;
          pending = { ...tracked, checkout: { ...checkout, paymentId: result.razorpay_payment_id } };
          await this.paymentRepository.savePurchase(userId, pending);
          await this.paymentRepository.verifyPayment({
            razorpayPaymentId: result.razorpay_payment_id,
            razorpayOrderId: orderId,
            razorpaySignature: result.razorpay_signature,
          });
        } catch {
          // SDK cancellation and verification errors are not settlement evidence.
        }
        return this.confirm(pending.checkout ? pending : tracked);
      }
      await this.paymentRepository.savePurchase(userId, tracked);
      return this.confirm(tracked);
    } catch {
      return PAYMENT_STATUS.PENDING;
    }
  }

  private async lookup(purchase: PendingPurchase) {
    const { checkout } = purchase;
    if (!checkout) return undefined;
    const history = await this.paymentRepository.getTransactionHistory();
    return history.find(entry => entry.id === checkout.transactionId &&
      entry.gatewayOrderId === checkout.orderId && entry.userId === purchase.userId &&
      entry.planId === purchase.planId && entry.amount === purchase.amount && entry.currency === purchase.currency &&
      (!checkout.paymentId || entry.gatewayPaymentId === checkout.paymentId));
  }

  private async confirm(purchase: PendingPurchase): Promise<CheckoutState> {
    const entry = await this.lookup(purchase).catch(() => undefined);
    return entry ? this.finish(purchase, entry) : PAYMENT_STATUS.PENDING;
  }

  private async finish(purchase: PendingPurchase, entry: PaymentTransaction): Promise<CheckoutState> {
    const state = paymentState(entry);
    if (state !== PAYMENT_STATUS.SUCCESS && state !== PAYMENT_STATUS.CANCELLED &&
        state !== PAYMENT_STATUS.FAILED && state !== PAYMENT_STATUS.REFUNDED) return PAYMENT_STATUS.PENDING;
    await this.paymentRepository.clearPurchase(purchase.userId);
    return state;
  }

  async getWalletSummary(): Promise<WalletSummary> {
    return this.paymentRepository.getWalletSummary();
  }

  async getTransactionHistory(): Promise<PaymentTransaction[]> {
    return this.paymentRepository.getTransactionHistory();
  }
}

