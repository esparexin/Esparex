import type { ListingTypeValue } from '@esparex/contracts';

export interface PreparedPayload {
    listingType?: ListingTypeValue;
    categoryId?: string;
    brandId?: string;
    modelId?: string;
    screenSize?: string;
    title?: string;
    description?: string;
    price?: number;
    images?: string[];
    thumbnails?: string[];
    locationId?: unknown;
    location?: Record<string, unknown>;
    locationPath?: string[];
    sparePartIds?: string[];
    sparePartId?: string;
    isFree?: boolean;
    deviceCondition?: string;
    imageHashes?: string[];
    seoSlug?: string;
    sellerId?: string;
    createdAt?: Date;
    updatedAt?: Date;
    publishedAt?: Date;
    status?: string;
    moderationStatus?: string;
    [key: string]: unknown;
    moderationReason?: string;
    expiresAt?: Date;
    fraudScore?: number;
    listingQualityScore?: number;
    sparePartsSnapshot?: Record<string, unknown>[];
    duplicateFingerprint?: string;
    $push?: {
        timeline: {
            status: string;
            timestamp: Date;
            reason: string;
        };
    };

    // Service & Spare Part extensions
    priceMin?: number;
    priceMax?: number;
    diagnosticFee?: number;
    deviceType?: string;
    serviceTypeIds?: string[];
    businessId?: unknown;
    sellerType?: 'user' | 'business';
    attributes?: Record<string, unknown>;
}
