import { z } from 'zod';

const slots = z.number().int().nonnegative();
export const postingBalanceSchema = z.object({
    totalRemaining: slots,
    freeLimit: slots,
    freeUsed: slots,
    freeRemaining: slots,
    paidCredits: slots,
});

export const postingBalanceSuccessSchema = z.object({
    success: z.literal(true),
    data: postingBalanceSchema,
});

export type PostingBalancePayload = z.infer<typeof postingBalanceSchema>;

export interface PostingBalanceResponse {
    success?: boolean;
    data?: PostingBalancePayload;
    error?: string;
}
