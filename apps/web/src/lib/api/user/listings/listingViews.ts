import { type Ad } from "@esparex/contracts";
import { type PaginationEnvelope } from '@/lib/api/result';
import type { LocationLevel } from '@/types/location';

// --- Shared Constants & Types ---

// P4: OBJECT_ID_PATTERN + identifier helpers live in ./listingIdNormalizer.
export interface UserListing extends Ad {
    priceMin?: number | null;
    priceMax?: number | null;
    isChatLocked?: boolean;
    serviceId?: string;
    sparePartId?: string;
    onsiteService?: boolean;
    turnaroundTime?: string;
    deviceType?: string;
    locationId?: string;
    warranty?: string;
    /** Resolved service type objects from the backend aggregation pipeline (serviceTypeIds → name). */
    serviceTypes?: Array<{ _id?: string; name?: string; slug?: string; }>;
}

export interface ListingFilters {
    categoryId?: string;
    category?: string;
    brandId?: string;

    modelId?: string;
    locationId?: string;
    level?: LocationLevel;
    minPrice?: number;
    maxPrice?: number;
    deviceCondition?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
    cursor?: string;
    sellerId?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    sortBy?: string;
    type?: string;
}

export interface ListingPageResult {
    data: UserListing[];
    pagination: PaginationEnvelope;
}

export interface ListingAnalytics {
    id?: string | number;
    views?: number | {
        total?: number;
        unique?: number;
        lastViewedAt?: string;
    };
}
