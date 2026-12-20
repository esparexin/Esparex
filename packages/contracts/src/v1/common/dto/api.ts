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
