import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { sendErrorResponse } from "../../utils/errorResponse";
import { sendSuccessResponse } from "../../utils/respond";
import { getSingleParam } from '../../utils/requestParams';
import { AdAggregationService } from '@esparex/core';
import { AdDetailService } from '@esparex/core';
import { getAdsQuerySchema } from '@esparex/core';
import { respond } from "../../utils/respond";
import { PaginatedResponse } from "@esparex/contracts";
import { normalizeRole, isAdminRole } from '@esparex/core';
import { Ad } from "@esparex/contracts";
import type { AuthUser } from '../../types/auth.types';
import { CACHE_TTLS, buildDeterministicSearchCacheKey, getCache, setCache } from '@esparex/core';
import { hasLegacyAdUserIdAlias, sendLegacyAliasError, getViewerIdForFeed, type CachedSearchResult, asCachedSearchResult, buildGetAdsFilters, buildPaginationOptions, normalizePagination, sendPaginatedResponse } from './listingSearchRequest';

export { getNearbyListings, getHomeFeed, getTrending, getListingSuggestions } from './listingFeedController';
/**
 * GET /api/v1/listings/:id
 */
export const getListingDetail = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const idOrSlug = getSingleParam(req, res, 'id', { error: 'Invalid Listing ID or Slug' });
        if (!idOrSlug) return;

        const viewer = req.user as AuthUser;
        const viewerId = viewer?._id?.toString();
        const viewerRole = normalizeRole(viewer?.role);
        const isAdmin = isAdminRole(viewerRole);

        let adId: string | null = null;
        if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
            adId = idOrSlug;
        }

        if (!adId) {
            adId = await AdDetailService.getAdIdBySlug(idOrSlug, { isDeleted: { $ne: true } });
        }

        if (!adId) {
            return sendErrorResponse(req, res, 404, 'Listing not found');
        }

        const ad = await AdDetailService.getListingDetailById(adId);

        if (!ad || (ad as { isDeleted?: boolean }).isDeleted) {
            return sendErrorResponse(req, res, 404, 'Listing not found');
        }

        const sellerNode = (ad as { sellerId?: unknown }).sellerId;
        const sellerId = (
            sellerNode && typeof sellerNode === 'object'
                ? (sellerNode as { _id?: unknown; id?: unknown })._id ?? (sellerNode as { id?: unknown }).id
                : sellerNode
        );
        const isOwner = Boolean(viewerId && sellerId && String(sellerId) === viewerId);

        const moderationStatus = typeof (ad as { moderationStatus?: unknown }).moderationStatus === 'string'
            ? ((ad as { moderationStatus: string }).moderationStatus).trim().toLowerCase()
            : '';
        const isModerationBlocked = moderationStatus === 'rejected' || moderationStatus === 'suspended' || moderationStatus === 'removed';

        // Only deleted ads (checked above) and moderation-blocked ads (for non-owners) return 404.
        // Expired and sold listings remain accessible so users and owners can view expired ad details.
        if (!isAdmin && !isOwner && isModerationBlocked) {
            return sendErrorResponse(req, res, 404, 'Listing not found');
        }

        return sendSuccessResponse(res, ad);
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/v1/listings
 */
export const getListings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        if (hasLegacyAdUserIdAlias(req.query)) {
            return sendLegacyAliasError(req, res, 'query');
        }
        const viewerId = getViewerIdForFeed(req);
        const query = getAdsQuerySchema.parse(req.query);
        const requestedPage = Number(query.page ?? 1);
        const shouldUseSearchCache =
            !query.lat &&
            !query.lng &&
            !query.cursor &&
            Number.isFinite(requestedPage) &&
            requestedPage <= 5;

        let cacheKey: string | null = null;
        let cachedResult: CachedSearchResult | null = null;

        if (shouldUseSearchCache) {
            cacheKey = buildDeterministicSearchCacheKey(query);
            cachedResult = asCachedSearchResult(await getCache(cacheKey));

            if (cachedResult) {
                const pagination = {
                    ...(cachedResult.pagination ?? {}),
                    page: cachedResult.pagination?.page ?? query.page ?? 1,
                    limit: cachedResult.pagination?.limit ?? query.limit ?? 20
                };
                const payload = respond<PaginatedResponse<Ad>>({
                    success: true,
                    data: cachedResult.data as Ad[],
                    pagination
                });
                const etagValue = `W/"${Buffer.from(JSON.stringify(payload)).toString('base64').substring(0, 24)}"`;
                res.setHeader('ETag', etagValue);
                if (req.headers['if-none-match'] === etagValue) {
                    return res.status(304).end();
                }
                return res.json(payload);
            }
        }

        const result = await AdAggregationService.getAds(
            buildGetAdsFilters(query),
            buildPaginationOptions(query),
            { enforcePublicVisibility: true, viewerId }
        );

        if (cacheKey && shouldUseSearchCache) {

            await setCache(cacheKey, result, CACHE_TTLS.SEARCH);
        }

        const pagination = normalizePagination(result, query);

        return sendPaginatedResponse(req, res, result.data as Ad[], pagination);
    } catch (error: unknown) {
        next(error);
    }
};
