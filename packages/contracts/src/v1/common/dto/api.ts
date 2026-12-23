import { z } from 'zod';
import type { Ad } from '../../listings/schema/ad.schema';

export const responseTimestampSchema = z.union([z.iso.datetime({ offset: true }), z.date().transform(date => date.toISOString())]);

const responseMetaSchema = z.object({
    requestId: z.string().optional(),
    timestamp: z.iso.datetime(),
    path: z.string(),
});

export const successEnvelopeSchema = z.object({
    success: z.literal(true),
    data: z.unknown().nonoptional(),
    message: z.string().optional(),
    error: z.null(),
    meta: responseMetaSchema,
});

export const paginatedEnvelopeSchema = successEnvelopeSchema.extend({
    data: z.object({ items: z.array(z.unknown()) }),
    meta: responseMetaSchema.extend({
        pagination: z.object({
            page: z.number().int().positive(),
            limit: z.number().int().positive(),
            total: z.number().int().nonnegative(),
            pages: z.number().int().nonnegative(),
            totalPages: z.number().int().nonnegative(),
            hasMore: z.boolean(),
        }),
    }),
});

export const errorEnvelopeSchema = z.looseObject({
    success: z.literal(false),
    data: z.null(),
    error: z.string(),
    // Replay protection acknowledges previously processed payment events.
    status: z.union([z.literal(200), z.number().int().min(400).max(599)]),
    meta: responseMetaSchema,
});

export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasMore?: boolean;
    cursor?: string | null;
    nextCursor?: string;
}

export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total?: number;
        totalPages?: number;
        hasMore?: boolean;
        cursor?: string | null;
        nextCursor?: string;
    };
}

export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
}

export interface HomeAdsResponse {
    spotlight: Ad[];
    latest: Ad[];
}

export interface HomeFeedResponse {
    ads: Ad[];
    nextCursor: {
        createdAt: string;
        id: string;
    } | null;
    hasMore: boolean;
    isFallback?: boolean;
}

export interface ContactResponse {
    mobile: string;
}

// Projected reads may omit totals (cursor pagination), never the page bounds.
export const responsePageSchema = paginatedEnvelopeSchema.shape.meta.shape.pagination
    .partial({ total: true, pages: true, totalPages: true, hasMore: true })
    .extend({ cursor: z.string().nullable().optional(), nextCursor: z.string().optional() })
    .passthrough();

export const resourceEnvelope = <T extends z.ZodType>(schema: T) =>
    successEnvelopeSchema.extend({ data: schema });

export const resourcePage = <T extends z.ZodType>(schema: T) =>
    paginatedEnvelopeSchema.extend({ data: z.object({ items: z.array(schema) }) });

// Older v1 transports omit error/meta or carry pagination at the top level.
export const compatibleSuccessSchema = successEnvelopeSchema
    .partial({ error: true, meta: true })
    .extend({
        meta: responseMetaSchema.partial().extend({ pagination: responsePageSchema.optional() }).optional(),
        pagination: responsePageSchema.optional(),
    });

export const responseKey = z.union([z.string().trim().min(1), z.number().int()]).transform(String);
const responseIdentity = z.looseObject({ id: responseKey.optional(), _id: responseKey.optional() })
    .transform((row, ctx) => {
        const id = row.id ?? row._id;
        if (!id || (row._id && row._id !== id)) {
            ctx.addIssue({ code: "custom", message: "Missing or inconsistent resource identity" });
            return z.NEVER;
        }
        return { ...row, id };
    });

export const responseReference = z.union([responseKey, responseIdentity]);

export function identifiedResource<T extends z.ZodObject>(schema: T) {
    return z.preprocess((input, ctx) => {
        const result = responseIdentity.safeParse(input);
        if (result.success) {
            // Old records may contain null for an omitted optional. Do not
            // touch nullable fields, required fields or unknown extensions.
            const fields: Record<string, z.ZodType> = schema.shape;
            for (const [name, value] of Object.entries(result.data)) {
                const field = fields[name];
                if (value === null && field instanceof z.ZodOptional && !field.safeParse(null).success) {
                    Reflect.deleteProperty(result.data, name);
                }
            }
            return result.data;
        }
        ctx.addIssue({ code: "custom", message: "Invalid resource identity" });
        return z.NEVER;
    }, schema);
}

// v1 clients can receive a decoded payload, a data wrapper or a full envelope.
export function responseData(value: unknown): unknown {
    if (!value || typeof value !== "object") return value;
    if ("success" in value) return compatibleSuccessSchema.parse(value).data;
    return "data" in value ? value.data : value;
}
