import mongoose from 'mongoose';
import { getAds } from '../../../../domains/listings/application/ad/AdAggregationService';
import { getAnyAdById } from '../../../../domains/listings/application/ad/AdDetailService';
import { LISTING_TYPE_VALUES } from '@esparex/contracts';
import { type ModerationListingType, MODERATION_STATUSES, isModerationStatus } from './ModerationCountsQuery';

export { MODERATION_STATUSES, type ModerationStatus, type ModerationListingType, type PublicLiveListingCounts, getModerationCounts } from './ModerationCountsQuery';
export type ListingModerationFilters = {
    status?: string | string[];
    sellerId?: string;
    categoryId?: string;
    brandId?: string;
    modelId?: string;
    isSpotlight?: boolean;
    locationId?: string;
    q?: string;
    minPrice?: number;
    maxPrice?: number;
    createdAfter?: string;
    createdBefore?: string;
    listingType?: ModerationListingType;
    sortBy?: 'newest' | 'oldest' | 'price_high' | 'price_low' | 'most_viewed' | 'risk_desc';
    expiryWarningStatus?: 'sent' | 'not_sent';
    expiringWithinDays?: number;
    spotlightWarningStatus?: 'sent' | 'not_sent';
    spotlightExpiringWithinDays?: number;
};

export type ModerationPagination = {
    page: number;
    limit: number;
};

export const normalizeModerationStatusFilter = (status?: string): string | string[] => {
    if (!status || status === 'all') return [...MODERATION_STATUSES];
    const normalized = status.trim().toLowerCase();
    if (!isModerationStatus(normalized)) return [...MODERATION_STATUSES];
    return normalized;
};

export const listModerationListings = async (
    filters: ListingModerationFilters,
    pagination: ModerationPagination
) => {
    const normalizedStatusFilter = Array.isArray(filters.status)
        ? filters.status
        : normalizeModerationStatusFilter(typeof filters.status === 'string' ? filters.status : undefined);

    return getAds(
        {
            status: normalizedStatusFilter,
            sellerId: filters.sellerId,
            categoryId: filters.categoryId,
            brandId: filters.brandId,
            modelId: filters.modelId,
            isSpotlight: filters.isSpotlight,
            locationId: filters.locationId,
            search: filters.q,
            minPrice: filters.minPrice,
            maxPrice: filters.maxPrice,
            createdAfter: filters.createdAfter,
            createdBefore: filters.createdBefore,
            listingType: filters.listingType,
            sortBy: filters.sortBy,
            expiryWarningStatus: filters.expiryWarningStatus,
            expiringWithinDays: filters.expiringWithinDays,
            spotlightWarningStatus: filters.spotlightWarningStatus,
            spotlightExpiringWithinDays: filters.spotlightExpiringWithinDays,
        },
        pagination,
        {
            trackListingTypeCompatMetrics: false,
            enforcePublicVisibility: false,
            disableLocationIntelligence: true,
        }
    );
};

export const getModerationListingById = async (id: string) => {
    return getAnyAdById(id);
};

export const isValidListingType = (value: unknown): value is ModerationListingType =>
typeof value === 'string' && LISTING_TYPE_VALUES.includes(value as ModerationListingType);

export const isValidObjectId = (id: string) => mongoose.Types.ObjectId.isValid(id);
