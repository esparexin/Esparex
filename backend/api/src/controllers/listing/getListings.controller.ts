import { hasViewerContext } from '../../middleware/publicCacheControl';
import { resourceEnvelope, listingResourceSchema } from "@esparex/contracts";
import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { sendErrorResponse } from "../../utils/errorResponse";
import { sendSuccessResponse } from "../../utils/respond";
import { getSingleParam } from '../../utils/requestParams';
import { AdAggregationService } from '@esparex/core';
import { AdDetailService } from '@esparex/core';
import { getAdsQuerySchema } from '@esparex/core';
import { LISTING_STATUS } from "@esparex/contracts";
import { normalizeRole, isAdminRole } from '@esparex/core';
import type { AuthUser } from '../../types/auth.types';
import { CACHE_TTLS, buildDeterministicSearchCacheKey, readThroughListingCache } from '@esparex/core';
import { hasLegacyAdUserIdAlias, sendLegacyAliasError, getViewerIdForFeed, listingPage, buildGetAdsFilters, buildPaginationOptions, normalizePagination, sendListingPage } from './listingSearchRequest';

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

        // Pending details are private even before the moderation status is populated.
        if (!isAdmin && !isOwner && (ad.status === LISTING_STATUS.PENDING || isModerationBlocked)) {
            return sendErrorResponse(req, res, 404, 'Listing not found');
        }

        return sendSuccessResponse(res, ad, { schema: resourceEnvelope(listingResourceSchema) });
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
            !hasViewerContext(req) &&
            query.lat === undefined &&
            query.lng === undefined &&
            !query.cursor &&
            Number.isFinite(requestedPage) &&
            requestedPage <= 5;

        const cacheKey = shouldUseSearchCache ? buildDeterministicSearchCacheKey(query) : null;
        const load = async () => {
            const result = await AdAggregationService.getAds(
                buildGetAdsFilters(query),
                buildPaginationOptions(query),
                { enforcePublicVisibility: true, viewerId }
            );
            return listingPage(result.data, normalizePagination(result, query));
        };
        if (!cacheKey) return sendListingPage(res, await load());
        let hit = false;
        const page = await readThroughListingCache(cacheKey, CACHE_TTLS.SEARCH, load, () => { hit = true; });
        return sendListingPage(res, hit ? listingPage(page.data, page.pagination) : page);
    } catch (error: unknown) {
        next(error);
    }
};
