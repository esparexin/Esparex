import type {
    Ad,
    HomeAdsPayload as CanonicalHomeAdsPayload,
    TrendingAdsPayload as CanonicalTrendingAdsPayload,
} from "@esparex/contracts";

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
    failed?: boolean;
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

// --- Feed & Search Payload Types ---

/**
 * Phase 3a (§5): wire shapes of `HomeAdsPayload` / `TrendingAdsPayload`
 * relocated to `@esparex/contracts`. These client views extend the canonical
 * wire payloads with fetch-state fields and the normalized `UserListing[]`
 * item type — a derived client view, not a shadow contract.
 */
export interface HomeAdsPayload extends Omit<CanonicalHomeAdsPayload, "ads"> {
    ads: UserListing[];
    isFallback?: boolean;
    /** Set when the request was superseded (aborted) — consumers must skip it without clearing state. */
    aborted?: boolean;
    failed?: boolean;
}

export interface HomeAdsRequestParams {
    cursor?: string | { createdAt: string; id?: string };
    locationId?: string;
    level?: LocationLevel;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    limit?: number;
    listingType?: string;
}

export interface TrendingAdsPayload extends Omit<CanonicalTrendingAdsPayload, "ads"> {
    ads: UserListing[];
}

export interface TrendingAdsRequestParams {
    locationId?: string;
    categoryId?: string;
    limit?: number;
}
