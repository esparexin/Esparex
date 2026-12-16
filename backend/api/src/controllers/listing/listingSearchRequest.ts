import { Request, Response } from 'express';
import { sendErrorResponse } from "../../utils/errorResponse";
import { getAdsQuerySchema } from '@esparex/core';
import { LISTING_STATUS } from "@esparex/contracts";
import { respond } from "../../utils/respond";
import { PaginatedResponse } from "@esparex/contracts";
import { normalizeRole, isAdminRole } from '@esparex/core';
import { ListingTypeValue } from "@esparex/contracts";
import type { AdFilters, PaginationOptions, AdsListResult } from '@esparex/core';

const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/**
 * Build common filter options for getAds calls.
 * Centralizes the repetitive filter object construction shared by getListings and getNearbyListings.
 */
export const buildGetAdsFilters = (query: ReturnType<typeof getAdsQuerySchema.parse>, overrides: Partial<AdFilters> = {}): AdFilters => ({
    listingType: query.listingType as ListingTypeValue | undefined,
    status: query.status || LISTING_STATUS.LIVE,
    categoryId: query.categoryId,
    category: query.category,
    brandId: query.brandId,
    modelId: query.modelId,
    locationId: query.locationId,
    level: query.level,
    sellerId: query.sellerId,
    isSpotlight: query.isSpotlight,
    search: query.q,
    minPrice: query.minPrice,
    maxPrice: query.maxPrice,
    deviceCondition: query.deviceCondition,
    sortBy: query.sortBy,
    radiusKm: query.radiusKm,
    lat: query.lat,
    lng: query.lng,
    ...overrides,
});

/**
 * Build pagination options from query.
 */
export const buildPaginationOptions = (query: ReturnType<typeof getAdsQuerySchema.parse>): PaginationOptions => ({
    page: query.page,
    limit: query.limit,
    cursor: query.cursor,
});

/**
 * Apply pagination defaults to result.
 */
export const normalizePagination = (result: AdsListResult, query: ReturnType<typeof getAdsQuerySchema.parse>) => ({
    ...result.pagination,
    page: result.pagination.page ?? query.page ?? 1,
    limit: result.pagination.limit ?? query.limit ?? 20
});

/**
 * Send paginated response with consistent formatting.
 */
export const sendPaginatedResponse = <T,>(
    req: Request,
    res: Response,
    data: T[],
    pagination: ReturnType<typeof normalizePagination>,
    etagData?: unknown
) => {
    const payload = respond<PaginatedResponse<T>>({
        success: true,
        data: data as T[],
        pagination
    });
    if (etagData) {
        const etagValue = `W/"${Buffer.from(JSON.stringify(etagData)).toString('base64').substring(0, 24)}"`;
        res.setHeader('ETag', etagValue);
        if (req.headers['if-none-match'] === etagValue) {
            return res.status(304).end();
        }
    }
    return res.json(payload);
};

export type CachedSearchResult = {
    data: unknown;
    pagination?: {
        page?: number;
        limit?: number;
    };
};

export const asCachedSearchResult = (value: unknown): CachedSearchResult | null => {
    if (!isRecord(value)) return null;
    const pagination = isRecord(value.pagination) ? value.pagination : undefined;
    return {
        data: value.data,
        pagination: pagination
            ? {
                page: typeof pagination.page === 'number' ? pagination.page : undefined,
                limit: typeof pagination.limit === 'number' ? pagination.limit : undefined,
            }
            : undefined,
    };
};

export const getViewerIdForFeed = (req: Request): string | undefined => {
    const user = req.user;
    if (!user?._id) return undefined;
    const role = normalizeRole(user.role);
    if (isAdminRole(role)) return undefined;
    return String(user._id);
};

export const hasLegacyAdUserIdAlias = (value: unknown): boolean =>
    Boolean(value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, 'userId'));

export const sendLegacyAliasError = (req: Request, res: Response, source: 'query') =>
    sendErrorResponse(
        req,
        res,
        400,
        '`userId` alias is no longer accepted in ad filters. Use `sellerId` instead.',
        {
            code: 'LEGACY_AD_USER_ID_ALIAS_REMOVED',
            details: {
                alias: 'userId',
                canonical: 'sellerId',
                source,
                rolloutPhase: 'PR-D',
            },
        }
    );
