import { unwrapApiPayload } from "@/lib/api/result";
import { isListingPromotionActive } from '@esparex/shared';
import { listingProjectionSchema, type ListingContactNumberResponse } from "@esparex/contracts";
import { normalizeAdStatus } from '@/lib/status/statusNormalization';
import { toSafeImageArray, toSafeImageSrc } from '@/lib/image/imageUrl';
import { normalizeToAppLocation as normalizeLocation } from '@/lib/location/locationService';
import { formatAppDate, decodeHtmlEntities } from '@/lib/formatters';
import { stripEmptyObjectIdFields as stripSharedObjectIdFields } from '../listingsShared';
import { OBJECT_ID_PATTERN, extractId } from './listingIdNormalizer';
import { type UserListing } from './listingViews';
import { toListingSchemaCompatible, normalizeImageUrl } from './listingSchemaInput';

export { type UserListing, type ListingFilters, type ListingPageResult, type ListingAnalytics } from './listingViews';
interface RawListingContactNumberResponse {
    phone?: string;
    mobile?: string;
    masked?: string;
}

// SSOT: canonical DTO lives in @esparex/contracts; the local duplicate was
// removed so response shape has a single owner.
export type { ListingContactNumberResponse };

// --- Helpers ---

// P4: normalizeListingIdentifier/isValidListingIdentifier/extractId live in
// ./listingIdNormalizer (single owner).
export function normalizeListingContactNumberResponse(data: unknown): ListingContactNumberResponse | null {
    if (!data || typeof data !== 'object') return null;

    const record = data as RawListingContactNumberResponse;
    const mobile =
        typeof record.mobile === 'string' && record.mobile.trim().length > 0
            ? record.mobile.trim()
            : typeof record.phone === 'string' && record.phone.trim().length > 0
                ? record.phone.trim()
                : undefined;
    const masked =
        typeof record.masked === 'string' && record.masked.trim().length > 0
            ? record.masked.trim()
            : undefined;

    if (!mobile && !masked) return null;

    return {
        ...(mobile ? { mobile } : {}),
        ...(masked ? { masked } : {}),
    };
}

function unwrapListingPayload(data: unknown, depth = 0): unknown {
    if (depth > 3 || !data || typeof data !== 'object') return data;
    const record = data as Record<string, unknown>;
    if ("success" in record) return unwrapListingPayload(unwrapApiPayload(record), depth + 1);
    if (record.ad && typeof record.ad === 'object') return record.ad;
    if (record.listing && typeof record.listing === 'object') return record.listing;
    if (record.data && typeof record.data === 'object') return unwrapListingPayload(record.data, depth + 1);
    return data;
}

export function normalizeListing(data: unknown): UserListing {
    const compatible = toListingSchemaCompatible(unwrapListingPayload(data));
    const validated = listingProjectionSchema.parse(compatible);
    const location = normalizeLocation(validated.location);
    const views = validated.views;

    const explicitSellerName =
        typeof validated.sellerName === 'string' && validated.sellerName.trim().length > 0
            ? validated.sellerName.trim()
            : '';
    const businessName =
        typeof validated.businessName === 'string' && validated.businessName.trim().length > 0
            ? validated.businessName.trim()
            : '';

    const isBusiness =
        validated.sellerType === 'business'
        || !!validated.businessId;

    const sellerName = (isBusiness && businessName)
        ? businessName
        : explicitSellerName || 'Esparex Seller';

    const verified = validated.verified === true;

    const decodedTitle = decodeHtmlEntities(validated.title || "");
    const decodedDescription = decodeHtmlEntities(validated.description || "");
    const decodedSellerName = decodeHtmlEntities(sellerName);
    const decodedBusinessName = validated.businessName ? decodeHtmlEntities(validated.businessName) : undefined;
    const decodedCategoryName = validated.categoryName ? decodeHtmlEntities(validated.categoryName) : undefined;
    const decodedBrandName = validated.brandName ? decodeHtmlEntities(validated.brandName) : undefined;
    const decodedModelName = validated.modelName ? decodeHtmlEntities(validated.modelName) : undefined;

    const rawRecord = validated;
    const spotlightExpiresAt = validated.spotlightExpiresAt;
    const nowMs = Date.now();
    const isSpotlight = isListingPromotionActive({
        expiresAt: spotlightExpiresAt,
        enabled: rawRecord.spotlight === true || validated.isSpotlight === true,
        now: nowMs,
    });

    const boostExpiresAt = validated.boostExpiresAt;
    const isBoosted = isListingPromotionActive({
        expiresAt: boostExpiresAt,
        enabled: rawRecord.boosted === true || validated.isBoosted === true,
        now: nowMs,
    });

    return {
        ...validated,
        sparePartsSnapshot: validated.sparePartsSnapshot?.map(part => ({ ...part, _id: part.id })),
        title: decodedTitle,
        description: decodedDescription,
        categoryName: decodedCategoryName,
        brandName: decodedBrandName,
        modelName: decodedModelName,
        businessName: decodedBusinessName,
        status: normalizeAdStatus(validated.status),
        id: String(validated.id || ''),
        images: toSafeImageArray(Array.isArray(validated.images) ? validated.images.map((image) => normalizeImageUrl(String(image))) : validated.images),
        image: toSafeImageSrc(Array.isArray(validated.images) && validated.images.length > 0 ? normalizeImageUrl(String(validated.images[0])) : (typeof validated.image === 'string' ? normalizeImageUrl(validated.image) : validated.image)),
        time: validated.createdAt ? formatAppDate(validated.createdAt) : undefined,
        isBusiness,
        verified,
        sellerName: decodedSellerName,
        sellerId: extractId(validated.sellerId) ?? '',
        views,
        location: (location || { city: "" }) as UserListing['location'],
        isSpotlight,
        spotlightExpiresAt,
        isBoosted,
        boostExpiresAt,
    } as UserListing;
}

export function stripEmptyObjectIdFields<T extends Record<string, unknown>>(payload: T): T {
    const cleaned = stripSharedObjectIdFields(payload, { extractId }) as Record<string, unknown>;
    if (cleaned.location && typeof cleaned.location === "object" && !Array.isArray(cleaned.location)) {
        const location = { ...(cleaned.location as Record<string, unknown>) };
        const locationId = extractId(location.locationId);
        if (locationId && OBJECT_ID_PATTERN.test(locationId)) {
            location.locationId = locationId;
        } else {
            delete location.locationId;
        }
        cleaned.location = location;
    }
    return cleaned as T;
}
