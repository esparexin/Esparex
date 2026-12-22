import { z } from 'zod';
import { responseTimestampSchema, successEnvelopeSchema } from '../../common/dto/api';

const count = z.number().int().nonnegative();
const receipt = z.looseObject({ id: z.string().min(1) });

// Keep the log fields read by existing clients, including the original audience.
export const AdminBroadcastEnvelopeSchema = successEnvelopeSchema.extend({
    data: z.discriminatedUnion('status', [
        receipt.extend({ status: z.literal('pending'), sendAt: responseTimestampSchema }),
        receipt.extend({
            status: z.enum(['sent', 'failed']),
            successCount: count,
            skippedCount: count,
            failureCount: count,
        }),
    ]),
});
