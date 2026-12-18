import mongoose from 'mongoose';
import { sanitizePersistedImageUrls } from '../../../../../utils/s3';

export type SortStage = Record<string, 1 | -1 | { $meta: 'textScore' }>;

export const normalizeAdImagesForResponse = <T extends Record<string, unknown>>(ad: T): T => {
    const rawImages = Array.isArray(ad.images) ? ad.images : [];
    const images = sanitizePersistedImageUrls(
        rawImages.filter((image): image is string => typeof image === 'string'),
        { fallbackToPlaceholder: false, allowPlaceholder: false }
    );

    return {
        ...ad,
        images
    };
};

export const extractLocationIdFromAd = (ad: Record<string, unknown>): string | null => {
    const locationValue = ad.location;
    if (!locationValue || typeof locationValue !== 'object') return null;
    const location = locationValue as Record<string, unknown>;
    const locationId = location.locationId;
    if (typeof locationId === 'string' && mongoose.Types.ObjectId.isValid(locationId)) {
        return locationId;
    }
    if (
        locationId &&
        typeof locationId === 'object' &&
        typeof (locationId as { toString?: () => string }).toString === 'function'
    ) {
        const candidate = (locationId as { toString: () => string }).toString();
        if (mongoose.Types.ObjectId.isValid(candidate)) return candidate;
    }
    return null;
};

export const buildAdSortStage = (filters: { sortBy?: string }): SortStage => {
    switch (filters.sortBy?.trim().toLowerCase()) {
        case 'distance': return { distance: 1, createdAt: -1 };
        case 'newest': return { createdAt: -1 };
        case 'oldest': return { createdAt: 1 };
        case 'price-low':
        case 'price_low': return { price: 1 };
        case 'price-high':
        case 'price_high': return { price: -1 };
        case 'trending': return { rankScore: -1 };
        case 'risk_desc':
        case 'risk-desc': return { fraudScore: -1, createdAt: -1 };
        case 'most_viewed':
        case 'most-viewed': return { viewsCount: -1, createdAt: -1 };
        default: return { listingQualityScore: -1, createdAt: -1 };
    }
};
