import { mongoose, Business } from './_shared/adServiceBase';
import { getListingRepository } from '../../../../composition/listings';
import { hydrateAdMetadata } from './AdAggregationService';
import type { IAd } from '../../../../models/Ad';
import logger from '../../../../utils/logger';

export { getReportedAdsAggregation } from './ReportedAdAggregation';
export { getAdSuggestions, getAdsByStatus, getAdIdBySlug } from './AdLookupQueries';
const extractRefId = (value: unknown): string | undefined => {
    if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
    }

    if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>;
        const candidate = record._id ?? record.id;
        if (typeof candidate === 'string' && candidate.trim().length > 0) {
            return candidate.trim();
        }
        if (candidate instanceof mongoose.Types.ObjectId) {
            return candidate.toString();
        }
    }

    if (value instanceof mongoose.Types.ObjectId) {
        return value.toString();
    }

    return undefined;
};

const canonicalizeListingContract = (detail: Record<string, unknown>) => {
    const categoryId = extractRefId(detail.categoryId);
    const brandId = extractRefId(detail.brandId);
    const modelId = extractRefId(detail.modelId);
    const businessId = extractRefId(detail.businessId);
    const sellerRecord =
        detail.sellerId && typeof detail.sellerId === 'object'
            ? detail.sellerId as Record<string, unknown>
            : null;
    const sellerId = extractRefId(detail.sellerId);

    if (categoryId) detail.categoryId = categoryId;
    if (brandId) detail.brandId = brandId;
    if (modelId) detail.modelId = modelId;
    if (businessId) detail.businessId = businessId;
    if (sellerId) detail.sellerId = sellerId;

    if (sellerRecord && typeof sellerRecord.name === 'string' && sellerRecord.name.trim().length > 0) {
        detail.sellerName = sellerRecord.name.trim();
    }

    if (sellerRecord && typeof sellerRecord.isVerified === 'boolean') {
        detail.verified = sellerRecord.isVerified;
    }

    return detail;
};

/**
 * Returns a specific ad by its ID with full seller details and flattened DTO shape.
 * Used for admin lookups and specialized public detail views.
 */
export const getAnyAdById = async (
    adId: string,
    _requesterId?: string
): Promise<Record<string, unknown> | null> => {
    void _requesterId;
    if (!mongoose.Types.ObjectId.isValid(adId)) return null;

    try {
        const ad = await getListingRepository().findOne({ ids: [adId], isDeleted: { $in: [true, false] } });
        if (!ad) return null;

        const User = (await import('../../../../models/User')).default;
        const seller = await User.findById(ad.sellerId).select('name avatar isVerified role trustScore').lean();
        const adRecord = { ...ad, sellerId: seller ? seller : ad.sellerId };

        if (!adRecord) return null;

        // Perform Split-DB hydration for catalog references
        await hydrateAdMetadata([adRecord as Record<string, unknown>]);

        // Use DTO/interface for ad
        const rawResult: unknown = { ...adRecord };
        const result = rawResult as Partial<IAd> & Record<string, unknown>;
        delete result.password;
        delete result.otp;
        delete result.otpExpiry;

        return canonicalizeListingContract(result);
    } catch (error) {
        logger.error('Failed to get ad by ID', {
            error: error instanceof Error ? error.message : String(error),
            adId
        });
        throw error;
    }
};

/**
 * Lightweight lookup for moderation checks.
 */
export const getAdForModerationById = async (id: string) => {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const ad = await getListingRepository().findById(id);
    if (!ad) return null;
    return { status: String(ad.status), reviewVersion: ad.reviewVersion as number, listingType: String(ad.listingType), isDeleted: Boolean(ad.isDeleted) };
};

export const getListingDetailById = async (adId: string) => {
    if (!mongoose.Types.ObjectId.isValid(adId)) {
        return null;
    }

    const ad = await getListingRepository().findById(adId);
    if (!ad) return null;

    const User = (await import('../../../../models/User')).default;
    const seller = await User.findById(ad.sellerId).select('name avatar trustScore isVerified status mobileVisibility role').lean();
    const adRecord = { ...ad, sellerId: seller ? seller : ad.sellerId };

    await hydrateAdMetadata([adRecord as Record<string, unknown>]);

    const rawDetail: unknown = adRecord;
    const detail = rawDetail as Record<string, unknown> & {
        categoryId?: unknown;
        brandId?: unknown;
        modelId?: unknown;
        businessId?: unknown;
        sellerId?: unknown;
        sellerType?: unknown;
    };

    canonicalizeListingContract(detail);
    detail.isBusiness = detail.sellerType === 'business' || Boolean(detail.businessId);

    if (detail.businessId && mongoose.Types.ObjectId.isValid(String(detail.businessId))) {
        const business = await Business.findById(detail.businessId)
            .select('name businessTypes location expiresAt isVerified status slug')
            .lean();

        if (business) {
            const rawBusiness: unknown = business;
            const businessRecord = rawBusiness as Record<string, unknown> & {
                name?: string;
                businessTypes?: string[];
                location?: { city?: string; state?: string } | null;
                expiresAt?: Date | string | null;
                isVerified?: boolean;
                status?: unknown;
            };

            if (typeof businessRecord.name === 'string' && businessRecord.name.trim().length > 0) {
                detail.businessName = businessRecord.name.trim();
            }
            if (Array.isArray(businessRecord.businessTypes) && businessRecord.businessTypes.length > 0) {
                const primaryType = businessRecord.businessTypes.find(
                    (type): type is string => typeof type === 'string' && type.trim().length > 0
                );
                if (primaryType) {
                    detail.businessType = primaryType;
                    detail.businessCategory = primaryType;
                }
            }
            if (businessRecord.location && typeof businessRecord.location === 'object') {
                const location = businessRecord.location;
                if (typeof location.city === 'string') {
                    detail.businessCity = location.city;
                }
                if (typeof location.state === 'string') {
                    detail.businessState = location.state;
                }
            }
            if (businessRecord.expiresAt) {
                detail.businessExpiresAt = businessRecord.expiresAt;
            }

            // Two-Condition Gate: Verified Badge requires BOTH
            // 1. business.isVerified === true (administrative trust record)
            // 2. activePlan.features.businessBadge === true (subscription entitlement)
            let planAllowsBadge = false;
            const sellerIdStr = typeof detail.sellerId === 'string'
                ? detail.sellerId
                : (detail.sellerId as { _id?: unknown; id?: string })?._id?.toString() || (detail.sellerId as { id?: string })?.id || '';

            if (sellerIdStr && mongoose.Types.ObjectId.isValid(sellerIdStr)) {
                try {
                    const UserPlan = (await import('../../../../models/UserPlan')).default;
                    const now = new Date();
                    const activeUserPlans = await UserPlan.find({
                        userId: sellerIdStr,
                        status: 'active',
                        $or: [{ endDate: { $gte: now } }, { endDate: null }],
                    }).populate<{ planId?: { features?: { businessBadge?: boolean } } }>('planId', 'features.businessBadge').lean();

                    planAllowsBadge = activeUserPlans.some(
                        (up) => (up.planId as { features?: { businessBadge?: boolean } })?.features?.businessBadge === true
                    );
                } catch {
                    planAllowsBadge = false;
                }
            }

            detail.verified = businessRecord.isVerified === true && planAllowsBadge;
        }
    }

    return detail;
};
