import { z } from 'zod';
import { objectIdSchema, purchaseIntentSchema, reservedOrderSchema, type ReservedOrder } from '@esparex/contracts';

export type PaymentOrder = ReservedOrder;

export const pendingPurchaseSchema = purchaseIntentSchema.extend({
  planId: objectIdSchema,
  checkout: reservedOrderSchema.pick({ transactionId: true, orderId: true }).extend({
    paymentId: z.string().min(1).optional(),
  }).optional(),
});
export type PendingPurchase = z.infer<typeof pendingPurchaseSchema>;
