import { paginatedEnvelopeSchema, responseTimestampSchema, successEnvelopeSchema, type Pagination } from '../../common/dto/api';
import { z } from 'zod';
import { objectIdSchema, optionalTrimmedStringSchema as optionalTrimmedString } from '../../common/schema/common.schemas';
import { coordinatesSchema } from '../../common/schema/coordinates.schema';

export const smartAlertFrequencySchema = z.enum(['daily', 'instant']);
const notificationChannelSchema = z.enum(['email', 'sms', 'push', 'whatsapp', 'in-app']);

export const smartAlertCriteriaBaseSchema = z.object({
    keywords: optionalTrimmedString,
    category: optionalTrimmedString,
    brand: optionalTrimmedString,
    model: optionalTrimmedString,
    categoryId: objectIdSchema.optional(),
    brandId: objectIdSchema.optional(),
    modelId: objectIdSchema.optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    condition: optionalTrimmedString,
    location: optionalTrimmedString,
    locationId: z.union([objectIdSchema, z.string(), z.literal(""), z.null()]).optional(),
    state: optionalTrimmedString,
    coordinates: coordinatesSchema.optional(),
});

export const smartAlertCriteriaSchema = smartAlertCriteriaBaseSchema
    .superRefine((data, ctx) => {
        if (
            typeof data.minPrice === 'number' &&
            typeof data.maxPrice === 'number' &&
            data.maxPrice < data.minPrice
        ) {
            ctx.addIssue({
                path: ['maxPrice'],
                code: z.ZodIssueCode.custom,
                message: 'Maximum price must be greater than minimum price',
            });
        }
    });

export const smartAlertBodyBaseSchema = z
    .object({
        alertName: optionalTrimmedString,
        name: optionalTrimmedString,
        criteria: smartAlertCriteriaSchema.optional(),
        frequency: smartAlertFrequencySchema.optional(),
        coordinates: coordinatesSchema.optional(),
        radiusKm: z.coerce.number().min(1).max(500).optional(),
        notificationChannels: z.array(notificationChannelSchema).min(1).max(3).optional(),
    })
    .strict();

export { smartAlertBodyBaseSchema as smartAlertBodySchema };

const normalizeSmartAlertBody = (
    data: z.infer<typeof smartAlertBodyBaseSchema>,
    options: { applyFrequencyDefault: boolean }
) => {
    const normalizedName = data.name ?? data.alertName;
    const rest = { ...data };
    delete rest.alertName;
    return {
        ...rest,
        name: normalizedName,
        ...(options.applyFrequencyDefault ? { frequency: data.frequency ?? 'instant' } : {}),
    };
};

export const SmartAlertCreateSchema = smartAlertBodyBaseSchema
    .superRefine((data, ctx) => {
        const candidateName = data.name ?? data.alertName;
        if (!candidateName) {
            ctx.addIssue({
                path: ['name'],
                code: z.ZodIssueCode.custom,
                message: 'Alert name is required',
            });
            return;
        }
        if (candidateName.length < 3 || candidateName.length > 100) {
            ctx.addIssue({
                path: ['name'],
                code: z.ZodIssueCode.custom,
                message: 'Alert name must be between 3 and 100 characters',
            });
        }

        if (!data.criteria || typeof data.criteria !== 'object') {
            ctx.addIssue({
                path: ['criteria'],
                code: z.ZodIssueCode.custom,
                message: 'Alert criteria is required',
            });
        }
    })
    .transform((data) => normalizeSmartAlertBody(data, { applyFrequencyDefault: true }));

export const SmartAlertUpdateSchema = smartAlertBodyBaseSchema
    .superRefine((data, ctx) => {
        if (Object.keys(data).length === 0) {
            ctx.addIssue({
                path: ['_root'],
                code: z.ZodIssueCode.custom,
                message: 'At least one field is required to update alert',
            });
            return;
        }

        const candidateName = data.name ?? data.alertName;
        if (candidateName && (candidateName.length < 3 || candidateName.length > 100)) {
            ctx.addIssue({
                path: ['name'],
                code: z.ZodIssueCode.custom,
                message: 'Alert name must be between 3 and 100 characters',
            });
        }
    })
    .transform((data) => normalizeSmartAlertBody(data, { applyFrequencyDefault: false }));

export type SmartAlertCreatePayload = z.infer<typeof SmartAlertCreateSchema>;
export type SmartAlertUpdatePayload = z.infer<typeof SmartAlertUpdateSchema>;

const deliveryLog = <T extends z.ZodRawShape>(identity: T) => z.object({
    ...identity,
    alertId: z.union([
        z.string(),
        z.object({
            ...identity,
            name: z.string(),
            criteria: z.record(z.string(), z.unknown()),
            user: z.string().optional()
        })
    ]),
    adId: z.union([
        z.string(),
        z.object({
            ...identity,
            title: z.string(),
            price: z.number(),
            location: z.string().optional(),
            status: z.string()
        })
    ]),
    deliveredAt: z.union([z.string(), z.date()]),
    userName: z.string().optional(),
    userEmail: z.string().optional(),
    adTitle: z.string().optional()
});

export const SmartAlertDeliveryLogSchema = deliveryLog({ _id: z.string() });
export type SmartAlertDeliveryLogDTO = z.infer<typeof SmartAlertDeliveryLogSchema>;

// API serialization converts Mongo identifiers on the log and both populated references.
const serializedLog = deliveryLog({ id: z.string() }).extend({ deliveredAt: responseTimestampSchema });
const adminPage = <T extends z.ZodType>(item: T) => successEnvelopeSchema.extend({
    data: z.object({
        items: z.array(item),
        pagination: paginatedEnvelopeSchema.shape.meta.shape.pagination.pick({
            page: true, limit: true, total: true, totalPages: true,
        }),
    }),
});
export const SmartAlertLogsEnvelopeSchema = adminPage(serializedLog);
export const AdminSmartAlertsEnvelopeSchema = adminPage(z.looseObject({
    id: z.string(),
    userId: z.string(),
    name: z.string().optional(),
    criteria: z.record(z.string(), z.unknown()).optional(),
    isActive: z.boolean(),
    expiresAt: responseTimestampSchema.optional(),
    expiryWarningCount: z.number().int().nonnegative().optional(),
    expiryWarningSentAt: responseTimestampSchema.optional(),
}));
export type AdminSmartAlertFilters = Pick<Pagination, 'page' | 'limit'> & { q?: string };

export const SmartAlertMatchAdSummarySchema = z.object({
    id: z.string(),
    title: z.string(),
    price: z.number(),
    currency: z.string().optional(),
    images: z.array(z.string()).optional(),
    status: z.string(),
    location: z.object({
        city: z.string().optional(),
        state: z.string().optional(),
        display: z.string().optional(),
    }).optional(),
    seoSlug: z.string().optional(),
    listingType: z.string().optional(),
});

export type SmartAlertMatchAdSummaryDTO = z.infer<typeof SmartAlertMatchAdSummarySchema>;

export const SmartAlertMatchSchema = z.object({
    id: z.string(),
    alertId: z.string(),
    alertName: z.string(),
    deliveredAt: z.union([z.string(), z.date()]),
    isRead: z.boolean(),
    adId: z.string(),
    actionUrl: z.string().optional(),
    ad: SmartAlertMatchAdSummarySchema.nullable().optional(),
});

export type SmartAlertMatchDTO = z.infer<typeof SmartAlertMatchSchema>;

export const SMART_ALERT_MATCH_PAGE = { page: 1, limit: 10, maxLimit: 50 } as const;

export const SmartAlertMatchesResponseSchema = z.object({
    matches: z.array(SmartAlertMatchSchema),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().positive(),
    totalPages: z.number().int().positive(),
});

export type SmartAlertMatchesResponseDTO = z.infer<typeof SmartAlertMatchesResponseSchema>;

export const SmartAlertQuotaSchema = z.object({
    limit: z.number(),
    used: z.number(),
    remaining: z.number(),
    resetsAt: z.string(),
});

export type SmartAlertQuotaDTO = z.infer<typeof SmartAlertQuotaSchema>;

export const SmartAlertMatchesEnvelopeSchema = z.object({
    success: z.literal(true),
    data: SmartAlertMatchesResponseSchema,
});

export type SmartAlertMatchesEnvelope = z.infer<typeof SmartAlertMatchesEnvelopeSchema>;

export const SmartAlertQuotaEnvelopeSchema = z.object({
    success: z.literal(true),
    data: SmartAlertQuotaSchema,
});
