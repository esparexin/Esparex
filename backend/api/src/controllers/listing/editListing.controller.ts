import { resourceEnvelope, listingProjectionSchema } from "@esparex/contracts";
import { Request, Response, NextFunction } from 'express';
import { sendErrorResponse } from "../../utils/errorResponse";
import { sendSuccessResponse } from "../../utils/respond";
import { getSingleParam } from '../../utils/requestParams';
import { LISTING_STATUS } from "@esparex/contracts";
import { AdMutationService } from '@esparex/core';
import { collectImmutableFieldErrors, hasOwnField } from '@esparex/core';
import type { AuthUser } from '../../types/auth.types';

const LOCKED_AD_EDIT_FIELD_MESSAGES: Record<string, string> = {
    categoryId: 'Category cannot be changed while editing a listing.',
    brandId: 'Brand cannot be changed while editing a listing.',
    modelId: 'Model cannot be changed while editing a listing.',
    sparePartId: 'Spare part cannot be changed while editing a listing.',
    screenSize: 'Screen size cannot be changed while editing a listing.',
    deviceCondition: 'Device condition cannot be changed while editing a listing.',
    listingType: 'Listing type cannot be changed while editing a listing.',
    sellerId: 'Seller cannot be changed while editing a listing.',
    sellerType: 'Seller type cannot be changed while editing a listing.',
    status: 'Status cannot be changed while editing a listing.',
    moderationStatus: 'Moderation status cannot be changed while editing a listing.',
    approvedAt: 'Approval metadata cannot be changed while editing a listing.',
    approvedBy: 'Approval metadata cannot be changed while editing a listing.',
    isDeleted: 'Deletion state cannot be changed while editing a listing.',
    deletedAt: 'Deletion state cannot be changed while editing a listing.',
    expiresAt: 'Expiry cannot be changed while editing a listing.',
};

/**
 * PATCH /api/v1/listings/:id/edit
 */
export const editListing = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const id = getSingleParam(req, res, 'id', { error: 'Invalid Listing ID' });
        if (!id) return;

        const user = req.user as AuthUser;
        const listing = req.listing;
        if (!listing) return;

        const body = req.body as Record<string, unknown>;
        const lockErrors = collectImmutableFieldErrors(body, LOCKED_AD_EDIT_FIELD_MESSAGES);

        // Lifecycle Guard: Location is immutable once live or pending
        if (
            listing.status === LISTING_STATUS.LIVE
            && (hasOwnField(body, 'location') || hasOwnField(body, 'locationId'))
        ) {
            lockErrors.push({
                field: hasOwnField(body, 'location') ? 'location' : 'locationId',
                message: 'Location cannot be changed once a listing is live or under review.',
                code: 'IMMUTABLE_FIELD',
            });
        }

        // Lifecycle Guard: terminal statuses are read-only
        if (
            listing.status === LISTING_STATUS.EXPIRED ||
            listing.status === LISTING_STATUS.REJECTED
        ) {
            return sendErrorResponse(
                req, res, 400,
                'Expired or rejected listings are strictly read-only and cannot be edited'
            );
        }

        // Lifecycle Guard: pending listings are view-only
        if (listing.status === LISTING_STATUS.PENDING) {
            return sendErrorResponse(
                req, res, 400,
                'Pending listings are view-only and cannot be edited'
            );
        }

        if (lockErrors.length > 0) {
            return sendErrorResponse(req, res, 400, 'Validation failed', {
                code: 'LOCKED_FIELDS',
                details: lockErrors,
            });
        }

        const updatedListing = await AdMutationService.updateAd(id, body, {
            actor: 'USER',
            authUserId: user._id.toString(),
            sellerId: user._id.toString()
        });

        return sendSuccessResponse(res, updatedListing, { schema: resourceEnvelope(listingProjectionSchema), message: 'Listing updated successfully' });
    } catch (error) {
        next(error);
    }
};
