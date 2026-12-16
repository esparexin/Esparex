import { Request, Response, NextFunction } from 'express';
import { sendErrorResponse } from "../../utils/errorResponse";
import { sendSuccessResponse } from "../../utils/respond";
import { AdAggregationService } from '@esparex/core';
import * as feedService from '@esparex/core/domains/discovery';
import * as trendingService from '@esparex/core/domains/discovery';
import { z } from 'zod';
import { getAdsQuerySchema, homeFeedQuerySchema, trendingAdsQuerySchema } from '@esparex/core';
import { LISTING_STATUS } from "@esparex/contracts";
import { respond } from "../../utils/respond";
import { HomeFeedResponse, ApiResponse } from "@esparex/contracts";
import { Ad } from "@esparex/contracts";
import { hasLegacyAdUserIdAlias, sendLegacyAliasError, getViewerIdForFeed, buildGetAdsFilters, buildPaginationOptions, normalizePagination, sendPaginatedResponse } from './listingSearchRequest';

/**
 * GET /api/v1/listings/nearby
 */
export const getNearbyListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (hasLegacyAdUserIdAlias(req.query)) {
            return sendLegacyAliasError(req, res, 'query');
        }
        const viewerId = getViewerIdForFeed(req);
        const query = getAdsQuerySchema.parse({
            ...req.query,
            status: typeof req.query.status === 'string' ? req.query.status : LISTING_STATUS.LIVE,
            sortBy: 'distance'
        });

        if (!Number.isFinite(Number(query.lat)) || !Number.isFinite(Number(query.lng))) {
            return sendErrorResponse(req, res, 400, 'lat and lng are required for nearby search');
        }

        const result = await AdAggregationService.getAds(
            buildGetAdsFilters(query, {
                sortBy: 'distance',
                radiusKm: query.radiusKm || 25,
            }),
            buildPaginationOptions(query),
            {
                enforcePublicVisibility: true,
                disableLocationIntelligence: true,
                viewerId
            }
        );

        const pagination = normalizePagination(result, query);

        return sendPaginatedResponse(req, res, result.data as Ad[], pagination);
    } catch (error: unknown) {
        next(error);
    }
};

/**
 * GET /api/v1/listings/home
 */
export const getHomeFeed = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const query = homeFeedQuerySchema.parse(req.query);
        const limit = query.limit ?? 20;
        const cursorRaw = query.cursor;
        const cursorId = query.cursorId;
        const cursor = cursorRaw
            ? (cursorId
                ? { createdAt: cursorRaw, id: cursorId }
                : cursorRaw)
            : undefined;

        const data = await feedService.getHomeFeedAds({
            cursor,
            limit,
            locationId: query.locationId,
            level: query.level,
            lat: query.lat,
            lng: query.lng,
            radiusKm: query.radiusKm,
            categoryId: query.categoryId,
            listingType: query.listingType,
        });

        const payload = respond<ApiResponse<HomeFeedResponse>>({
            success: true,
            data: data
        });
        const etagValue = `W/"${Buffer.from(JSON.stringify(payload)).toString('base64').substring(0, 24)}"`;
        res.setHeader('ETag', etagValue);
        res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
        if (req.headers['if-none-match'] === etagValue) {
            return res.status(304).end();
        }
        return res.json(payload);
    } catch (error: unknown) {
        return next(error);
    }
};

/**
 * GET /api/v1/listings/trending
 */
export const getTrending = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const query = trendingAdsQuerySchema.parse(req.query);

        const data = await trendingService.getTrendingAds({
            limit: query.limit ?? 20,
            locationId: query.locationId,
            categoryId: query.categoryId,
        });

        return res.json(respond<ApiResponse<{ ads: Ad[] }>>({
            success: true,
            data: data as { ads: Ad[] }
        }));
    } catch (error: unknown) {
        return next(error);
    }
};

/**
 * GET /api/v1/listings/suggestions
 */
export const getListingSuggestions = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const rawQ = req.query.q;
        const q = z.string().min(1).max(100).optional().parse(
            typeof rawQ === 'string' ? rawQ.trim() || undefined : undefined
        ) ?? '';
        const data = await AdAggregationService.getListingSuggestions(q);
        return sendSuccessResponse(res, data);
    } catch (error) {
        next(error);
    }
};
