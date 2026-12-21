import { z } from 'zod';
import { objectIdSchema } from '../../common/schema/common.schemas';
import { PAYMENT_STATUS_VALUES } from '../enums/paymentStatus';

export const purchaseIntentSchema = z.object({
    reference: z.string().uuid().toLowerCase(),
    userId: objectIdSchema,
    amount: z.number().finite().nonnegative(),
    currency: z.string().length(3)
}).strict();

export const paymentOrderRequestSchema = z.object({
    planId: objectIdSchema,
    purchase: purchaseIntentSchema.optional()
}).strict();

export type CreatePaymentOrderPayload = z.infer<typeof paymentOrderRequestSchema>;
export type PurchaseIntent = z.infer<typeof purchaseIntentSchema>;

export const reservedOrderSchema = purchaseIntentSchema.omit({ userId: true }).extend({
    transactionId: objectIdSchema,
    orderId: z.string().min(1),
    keyId: z.string(),
    status: z.enum(PAYMENT_STATUS_VALUES),
    userName: z.string().optional(),
    userEmail: z.string().optional(),
    userPhone: z.string().optional()
});

export type ReservedOrder = z.infer<typeof reservedOrderSchema>;

export interface PaymentHistoryEntry {
    id: string;
    userId: string;
    planId?: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    planName?: string;
    amount: number;
    currency: string;
    status: ReservedOrder['status'];
    applied?: boolean;
    createdAt: string;
}
