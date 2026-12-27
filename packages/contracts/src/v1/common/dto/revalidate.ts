import { z } from 'zod';

export const LISTING_CACHE_TAG = 'home-ads';
export const REVALIDATE_SECRET_HEADER = 'x-revalidate-secret';
export const REVALIDATE_PATH = '/internal/revalidate';

export const revalidatePayloadSchema = z.strictObject({
    tag: z.literal(LISTING_CACHE_TAG),
    path: z.literal('/').default('/'),
});

export type RevalidatePayload = z.input<typeof revalidatePayloadSchema>;

export const revalidateResponseSchema = z.discriminatedUnion('success', [
    revalidatePayloadSchema.extend({ success: z.literal(true), revalidated: z.literal(true) }),
    z.strictObject({ success: z.literal(false), message: z.enum(['Unauthorized', 'Invalid request', 'Revalidation failed']) }),
]);
