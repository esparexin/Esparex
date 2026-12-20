import { serializeDoc } from '@esparex/core';
import { ApiResponse } from './apiResponse';

/**
 * Enforces explicit type checking for API response payloads 
 * and automatically normalizes Mongo _id to id.
 */
export function respond<T>(payload: T): T {
    return serializeDoc(payload);
}

export const sendSuccessResponse = ApiResponse.sendSuccess;
export const sendPaginatedResponse = ApiResponse.sendPaginated;
