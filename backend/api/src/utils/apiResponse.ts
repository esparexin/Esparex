import type { Request, Response } from 'express';
import type { ZodType } from 'zod';
import { type Pagination, errorEnvelopeSchema, paginatedEnvelopeSchema, successEnvelopeSchema } from '@esparex/contracts';
import { AppError, isZodError, serializeDoc } from '@esparex/core';
import { TraceContext } from '@esparex/shared';

function responseMeta(req: Request) {
    return {
        requestId: TraceContext.getCorrelationId(),
        timestamp: new Date().toISOString(),
        path: req.originalUrl || req.path || 'unknown',
    };
}

export function parseResponse<T>(schema: ZodType<T>, payload: unknown) {
    try {
        return schema.parse(payload);
    } catch (error) {
        if (!isZodError(error)) throw error;
        throw new AppError('Invalid server response', 500, 'INVALID_SERVER_RESPONSE');
    }
}

export class ApiResponse {
    // Schema-backed callers supply a resource envelope. The generic default
    // validates transport metadata only, including nullable acknowledgements.
    static sendSuccess(
        res: Response,
        data: unknown,
        options?: string | { schema: ZodType; message?: string },
        statusCode = 200
    ) {
        const message = typeof options === 'string' ? options : options?.message;
        const schema = typeof options === 'object' ? options.schema : successEnvelopeSchema;
        const payload = parseResponse(schema, {
            success: true,
            data: serializeDoc(data),
            error: null,
            meta: responseMeta(res.req),
            ...(message ? { message } : {}),
        });
        return res.status(statusCode).json(payload);
    }

    static sendError(req: Request, res: Response, status: number, error: string, options: Record<string, unknown> = {}) {
        const payload = errorEnvelopeSchema.parse({
            ...options,
            success: false,
            data: null,
            error,
            meta: responseMeta(req),
            status,
        });
        return res.status(status).json(payload);
    }

    static sendPaginated(
        res: Response,
        { items, total, page, limit }: Pick<Pagination, 'total' | 'page' | 'limit'> & { items: unknown[] },
        schema: ZodType = paginatedEnvelopeSchema
    ) {
        const totalPages = Math.ceil(total / limit);
        const payload = parseResponse(schema, {
            success: true,
            data: { items: serializeDoc(items) },
            error: null,
            meta: {
                ...responseMeta(res.req),
                pagination: { page, limit, total, pages: totalPages, totalPages, hasMore: page < totalPages },
            },
        });
        return res.status(200).json(payload);
    }
}
