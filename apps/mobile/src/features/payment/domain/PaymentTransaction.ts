import { PAYMENT_STATUS, type PaymentHistoryEntry } from '@esparex/contracts';

export type PaymentTransaction = PaymentHistoryEntry;

export function paymentState(entry: PaymentTransaction) {
  if (entry.status === PAYMENT_STATUS.SUCCESS && entry.applied !== true) return PAYMENT_STATUS.PENDING;
  return entry.status;
}
