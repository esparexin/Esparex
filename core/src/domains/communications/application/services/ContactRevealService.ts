import { parseHexObjectId, requireObjectId, toObjectId } from '../../../../utils/idUtils';
import type mongoose from 'mongoose';
import { getListingRepository } from '../../../../composition/listings';
import User from '../../../../models/User';
import PhoneRevealLog from '../../../../models/PhoneRevealLog';
import PhoneRequest from '../../../../models/PhoneRequest';
import logger from '../../../../utils/logger';
import { normalizeMobileVisibility } from "@esparex/shared";
import { MOBILE_VISIBILITY } from '@esparex/contracts';
import { LISTING_STATUS } from '@esparex/contracts';
import { USER_STATUS } from '@esparex/contracts';
import { REQUEST_STATUS } from '@esparex/contracts';

type SellerContact = {
    _id?: mongoose.Types.ObjectId;
    mobile?: string;
    status?: string;
    mobileVisibility?: string;
};

/**
 * Mask phone number for display
 * e.g., "+1234567890" → "+1****7890"
 */
export const maskPhone = (phone?: string): string | undefined => {
    if (!phone || phone.length < 4) {
        return undefined;
    }

    const start = phone.substring(0, 3);
    const end = phone.substring(phone.length - 4);
    return `${start}****${end}`;
};

export interface LogPhoneRevealParams {
    entityId: string;
    entityType: 'ad' | 'service' | 'spare_part';
    sellerId: string;
    buyerId: string;
    ipAddress?: string;
    device?: string;
}

/**
 * Log when a phone number is revealed to a buyer
 * This helps track suspicious activity and validate business metrics
 */
export const logPhoneReveal = async (params: LogPhoneRevealParams): Promise<void> => {
    const { entityId, entityType, sellerId, buyerId, ipAddress, device } = params;
  
    try {
        const logData = {
            entityId: requireObjectId(entityId),
            entityType: entityType,
            sellerId: requireObjectId(sellerId),
            buyerId: requireObjectId(buyerId),
            ipAddress,
            device,
            revealedAt: new Date()
        };

        PhoneRevealLog.create(logData).catch((err: unknown) => {
            logger.error('Failed to create PhoneRevealLog document', { error: err instanceof Error ? err.message : String(err) });
        });

        logger.debug('Phone number revealed', {
            entityId,
            entityType,
            sellerId,
            buyerId,
            ipAddress,
            device,
            timestamp: logData.revealedAt.toISOString()
        });
    } catch (error) {
        logger.error('Failed to log phone reveal', {
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

/**
 * Canonical service for getting seller phone numbers for all listings
 */
export const getSellerPhone = async (
    entityId: string | mongoose.Types.ObjectId,
    entityType: 'ad' | 'service' | 'spare_part',
    buyerId?: string,
    metadata?: { ip?: string; device?: string }
): Promise<{
    phone?: string;
    mobile?: string;
    masked?: string;
    error?: string;
} | null> => {
    const id = toObjectId(entityId);
    if (!id) return null;

    try {
        const listing = await getListingRepository().findById(String(id));
        if (!listing) return { error: 'Listing not found' };

        const seller = await User.findById(listing.sellerId)
            .select('_id mobile status mobileVisibility')
            .lean() as SellerContact | null;
        if (!seller) return { error: 'Seller not found' };

        const sellerPhone = seller.mobile;
        const entityActive = listing.status === LISTING_STATUS.LIVE && !listing.isDeleted;
        const resolvedEntityType = (listing.listingType as 'ad' | 'service' | 'spare_part') || (entityType === 'spare_part' ? 'spare_part' : 'ad');

        const isOwner = Boolean(buyerId && seller._id && buyerId === seller._id.toString());

        if (!isOwner) {
            const sellerMobileVisibility = normalizeMobileVisibility(seller.mobileVisibility, MOBILE_VISIBILITY.SHOW);

            if (sellerMobileVisibility === MOBILE_VISIBILITY.HIDE) {
                return { error: 'HIDDEN' };
            }
            if (sellerMobileVisibility === MOBILE_VISIBILITY.ON_REQUEST) {
                const buyer = parseHexObjectId(buyerId);
                if (!buyer) return { error: 'REQUEST_REQUIRED' };
                const approvedRequest = await PhoneRequest.findOne({
                    buyerId: buyer,
                    sellerId: seller._id,
                    entityId: id,
                    entityType: resolvedEntityType,
                    status: REQUEST_STATUS.APPROVED,
                }).lean();

                if (!approvedRequest) {
                    return { error: 'REQUEST_REQUIRED' };
                }
            }
        }

        const sellerActive = seller.status === USER_STATUS.LIVE;

        if (!isOwner && (!entityActive || !sellerActive)) {
            const err = new Error('Phone number is unavailable for this listing.');
            (err as Error & { statusCode?: number }).statusCode = 403;
            throw err;
        }

        if (!buyerId) {
            const maskedPhone = maskPhone(sellerPhone);
            return { masked: maskedPhone };
        }

        if (buyerId && !isOwner) {
            logPhoneReveal({
                entityId: String(id),
                entityType: resolvedEntityType,
                sellerId: String(seller._id || ''),
                buyerId,
                ipAddress: metadata?.ip,
                device: metadata?.device
            }).catch((err: unknown) => {
                logger.error('Failed to log phone reveal', { error: err instanceof Error ? err.message : String(err) });
            });
        }

        return {
            phone: sellerPhone,
            mobile: sellerPhone,
        };
    } catch (error) {
        logger.error(`Failed to get listing phone`, {
            error: error instanceof Error ? error.message : String(error),
            entityId: String(id)
        });

        if ((error as Error & { statusCode?: number }).statusCode === 403) {
            throw error;
        }

        return { error: 'Failed to retrieve phone number' };
    }
};
