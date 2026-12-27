import { invalidateListing } from '../../../../events/listeners/CacheInvalidationListener';
import { getListingRepository, getListingUnitOfWork } from '../../../../composition/listings';
import { ListingTypeValue } from '@esparex/contracts';
import type { AdContext } from '../../../../types';
import { mutateStatus } from '../lifecycle/StatusMutationService';

// Leaf Services
import { updateAdLogic } from '../ad/AdUpdateService';
import type { PromoteAdParams } from '../ad/AdPromotionService';
import { applyPromotion } from '../../../boosts/application/services/ApplyPromotionService';
import { repostAdLogic } from '../ad/AdRepostService';
import { assertOwnership } from '../ad/AdPolicyService';

// Re-export for backward compatibility
export { assertOwnership };

export const updateAd = async (
    adId: string,
    data: unknown,
    context: AdContext,
    externalSession?: unknown
): Promise<Record<string, unknown> | null> => {
    const result = await updateAdLogic(adId, data, context, externalSession);
    if (result && !externalSession) await invalidateListing(adId);
    return result;
};

export const updateAdTransactional = async (options: {
    adId: string,
    patch: unknown,
    context: AdContext,
    optionalStatusTransition?: { toStatus: string, reason?: string }
}): Promise<Record<string, unknown> | null> => {
    const { adId, patch, context, optionalStatusTransition } = options;
    
    let result: Record<string, unknown> | null = null;
    await getListingUnitOfWork().executeTransaction(async (session) => {
        if (Object.keys(patch as object).length > 0) {
            result = await updateAdLogic(adId, patch, context, session);
        }
        if (optionalStatusTransition) {
            result = await mutateStatus({
                domain: 'ad',
                entityId: adId,
                toStatus: optionalStatusTransition.toStatus,
                actor: { type: context.actor === 'ADMIN' ? 'admin' : 'user', id: context.authUserId, ip: '', userAgent: '' },
                reason: optionalStatusTransition.reason,
                session
            });
        }
    });

    if (result) await invalidateListing(adId);
    return result;
};

export { type PromoteAdParams };

export const promoteAd = async (params: PromoteAdParams) => {
    const result = await applyPromotion({
        userId: params.userId, listingId: params.id, entityType: 'ad',
        promotionType: params.type === 'spotlight_cat' ? 'spotlight_cat' : 'spotlight_hp',
        durationDays: params.days ?? 7, isAdmin: params.isAdmin, legacySource: 'ad-mutation',
    });
    if (result) await invalidateListing(params.id);
    return result;
};

export { repostAdLogic as repostAd };

export const extendListingExpiry = async (
    id: string,
    expiresAt: Date,
    currentStatus: string,
    now: Date
) => {
    const result = await getListingRepository().updateOne(id, {
        $set: {
            expiresAt,
            expiryWarningCount: 0,
        },
        $unset: { expiryWarningSentAt: '', lastExpiryWarningChannel: '' },
        $push: {
            timeline: {
                status: currentStatus,
                timestamp: now,
                reason: 'Expiry extended by admin',
            },
        },
    });
    if (result) await invalidateListing(id);
    return result;
};

export const findOwnedService = async (
    id: string,
    userId: string | { toString(): string },
    listingType: string,
    fetchFull: boolean
) => {
    const sellerId = typeof userId === 'string' ? userId : userId.toString();
    if (fetchFull) {
        return getListingRepository().findOne({ ids: [id], listingType: listingType as ListingTypeValue, sellerId });
    }
    return getListingRepository().findOne({ ids: [id], listingType: listingType as ListingTypeValue, sellerId, isDeleted: { $ne: true } });
};
