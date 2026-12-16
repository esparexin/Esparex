import { Request, Response, NextFunction } from 'express';
import { sendErrorResponse } from "../../utils/errorResponse";
import { sendSuccessResponse } from "../../utils/respond";
import { getSingleParam } from '../../utils/requestParams';
import { LISTING_STATUS, ACTOR_TYPE } from "@esparex/contracts";
import { mutateStatus } from '@esparex/core';
import * as AdMutationService from '@esparex/core';
import { PromotionPolicyService } from '@esparex/core/domains/boosts';
import { applyPromotion } from '@esparex/core/domains/boosts';
import type { AuthUser } from '../../types/auth.types';

/**
 * POST /api/v1/listings/:id/repost
 */
export const repostListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = getSingleParam(req, res, 'id', { error: 'Invalid Listing ID' });
        if (!id) return;
        const userId = (req.user as AuthUser)._id.toString();

        const listing = req.listing;
        if (!listing) return;

        if (listing.status !== 'expired' && listing.status !== 'rejected') {
            return sendErrorResponse(req, res, 400, 'Only expired or rejected listings can be reposted');
        }

        const reposted = await AdMutationService.repostAd(id, userId);
        if (!reposted) {
            return sendErrorResponse(req, res, 404, 'Listing not found');
        }

        return sendSuccessResponse(res, reposted, 'Listing reposted successfully');
    } catch (error) {
        const knownError = error as { statusCode?: number, message?: string, code?: string };
        if (typeof knownError.statusCode === 'number') {
            return sendErrorResponse(
                req, res, knownError.statusCode,
                knownError.message || 'Unable to repost listing',
                { code: knownError.code }
            );
        }
        next(error);
    }
};

/**
 * POST /api/v1/listings/:id/promote
 * Promotion entry point
 */
export const promoteListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user as AuthUser;
        const listing = req.listing;
        if (!listing || !user) return;

        const userId = user._id ? user._id.toString() : (user.id ? String(user.id) : String(user));
        const { days = 30, type = 'spotlight_hp' } = (req.body || {}) as { days?: number; type?: string };
        const durationDays = Number(days) || 30;

        const policyResult = PromotionPolicyService.validatePromotionEligibility({
            listingType: listing.listingType || 'ad',
            status: listing.status,
            isSpotlight: (listing as Record<string, unknown>).isSpotlight as boolean | undefined,
            spotlightExpiresAt: (listing as Record<string, unknown>).spotlightExpiresAt as Date | string | undefined,
            isBoosted: (listing as Record<string, unknown>).isBoosted as boolean | undefined,
            boostExpiresAt: (listing as Record<string, unknown>).boostExpiresAt as Date | string | undefined,
            requestedType: type,
        });

        if (!policyResult.allowed) {
            return sendErrorResponse(
                req, res, 403,
                policyResult.reason || `Listings of type ${listing.listingType} cannot be promoted.`,
                { code: policyResult.code || 'PROMOTION_POLICY_REJECTED' }
            );
        }

        // P0-1: single boosts-domain applyPromotion (flag: ENABLE_UNIFIED_APPLY_PROMOTION).
        // The retired payments PromotionService flow is reachable only via the flag-OFF
        // flag-off branch inside applyPromotion.
        const promotionResult = await applyPromotion({
            userId,
            listingId: listing.id,
            entityType: listing.listingType === 'service' ? 'service' : 'ad',
            promotionType: type === 'push_to_top' || type === 'boost'
                ? 'push_to_top'
                : type === 'spotlight_cat' ? 'spotlight_cat' : 'spotlight_hp',
            durationDays,
            legacySource: 'listing-controller',
        });

        return sendSuccessResponse(
            res,
            {
                listingId: listing.id,
                promotionId: promotionResult.boost._id,
                boostType: promotionResult.boost.boostType,
                expiresAt: promotionResult.boost.endsAt,
            },
            'Promotion applied successfully! 🚀'
        );
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/v1/listings/:id/mark-sold
 * Retrospective sold marker for expired listings.
 * Routes through StatusMutationService to guarantee audit trail + cache invalidation.
 */
export const markListingStatusSold = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = req.user as AuthUser;
        const listing = req.listing;
        if (!listing) return;

        if (listing.status !== LISTING_STATUS.EXPIRED) {
            return sendErrorResponse(req, res, 400, 'Only expired listings can be retrospectively marked as sold via this endpoint');
        }

        if (listing.isSold === true) {
            return sendErrorResponse(req, res, 400, 'Listing is already marked as sold');
        }

        const soldReason = (req.body as { soldReason?: string })?.soldReason;

        // Route through StatusMutationService for a full audit trail, timeline entry,
        // StatusHistory record, and automatic cache invalidation.
        const updatedListing = await mutateStatus({
            domain: 'ad',
            entityId: listing.id,
            toStatus: LISTING_STATUS.SOLD,
            actor: {
                type: ACTOR_TYPE.USER,
                id: user._id.toString(),
            },
            reason: soldReason || 'Retrospectively marked as sold by owner (expired)',
            metadata: {
                action: 'listing_mark_sold_expired',
                sourceRoute: '/api/v1/listings/:id/mark-sold',
                listingType: listing.listingType,
            },
            patch: {
                isSold: true,
                soldAt: new Date(),
                soldReason,
                isChatLocked: true,
                $push: {
                    timeline: {
                        status: LISTING_STATUS.SOLD,
                        timestamp: new Date(),
                        reason: soldReason || 'Retrospectively marked as sold by owner (expired)',
                    },
                },
            },
        });

        return sendSuccessResponse(res, updatedListing, 'Listing marked as sold successfully');
    } catch (error) {
        next(error);
    }
};
