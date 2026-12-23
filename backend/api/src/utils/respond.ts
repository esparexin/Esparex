import { catalogResponseSchemas, resourceEnvelope } from '@esparex/contracts';
import type { Response } from 'express';
import { serializeDoc } from '@esparex/core';
import type { ZodType } from 'zod';
import { ApiResponse, parseResponse } from './apiResponse';

export function respond<T>(payload: T): T;
export function respond<T>(payload: unknown, schema: ZodType<T>): T;
export function respond(payload: unknown, schema?: ZodType) {
    const serialized = serializeDoc(payload);
    return schema ? parseResponse(schema, serialized) : serialized;
}

export const sendSuccessResponse = ApiResponse.sendSuccess;
export const sendPaginatedResponse = ApiResponse.sendPaginated;

export function sendCatalogResource(
    res: Response, model: keyof typeof catalogResponseSchemas, data: unknown, message?: string
) {
    return ApiResponse.sendSuccess(res, data, { schema: resourceEnvelope(catalogResponseSchemas[model]), message });
}
