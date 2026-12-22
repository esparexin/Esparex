import { generateId, isObjectIdInstance } from '../../../../utils/idUtils';
import { AppError } from '../../../../shared-kernel/errors/AppError';
import { sanitizePlainText } from '../../../../utils/stringUtils';
import { getListingRepository } from '../../../../composition/listings';
import { normalizeLocation } from '../../../location/application/LocationNormalizer';
import { normalizeGeoPoint } from '@esparex/shared';
import { generateUniqueSlugWithChecker } from '../../../../utils/slugGenerator';
import { LIFECYCLE_STATUS } from '@esparex/contracts';
import { resolveLocationPathIds } from '../../../../utils/locationHierarchy';
import { processImages } from '../../../../utils/imageProcessor';
import { sanitizeStoredImageUrls } from '../../../../utils/s3';
import type { AdContext } from '../../../../types';
import { computeActiveExpiry } from '../lifecycle/AdStatusService';
import { LISTING_TYPE, type ListingTypeValue } from '@esparex/contracts';
import { computeListingQualityScore } from '../../../../utils/adQualityScorer';
import { isLocalAutoApproveEnabled } from '../../../../config/env';
import { type PreparedPayload } from './ListingPayload';
import { applyListingRequirements } from './ListingRequirements';

export { type PreparedPayload } from './ListingPayload';
const toObjectIdString = (value: unknown): string | undefined => {
    if (isObjectIdInstance(value)) return value.toString();
    if (typeof value === 'string') return value.trim() || undefined;
    if (typeof value === 'number') return String(value);
    if (value && typeof value === 'object') {
        const candidate = (value as Record<string, unknown>)._id ?? (value as Record<string, unknown>).id;
        return typeof candidate === 'string' ? candidate.trim() || undefined : typeof candidate === 'number' ? String(candidate) : undefined;
    }
    return undefined;
};

// P3: spare-part validation lives in ./AdSparePartValidator (single owner).

/**
 * AdCreationService
 * Logic extracted from God-Service adService.ts
 */
export class AdCreationService {
    /**
     * AdCreationService: preparePayload
     * Normalizes input data, builds spare parts snapshots, and prepares the final document.
     */
    static async preparePayload(
        data: unknown,
        context: AdContext,
        partial: boolean = false,
        previous?: string | Pick<PreparedPayload, 'categoryId' | 'brandId' | 'modelId' | 'listingType' | 'sparePartId'>,
        adId?: string,
    ): Promise<PreparedPayload> {
        const source = (data && typeof data === 'object') ? (data as Record<string, unknown>) : {};
        const existing = typeof previous === 'string' ? { categoryId: previous } : previous;
        const listingType = existing?.listingType || (source.listingType as ListingTypeValue) || LISTING_TYPE.AD;

        // Reject legacy serviceTypes field immediately
        if (Object.prototype.hasOwnProperty.call(source, 'serviceTypes')) {
            throw new AppError(
                'serviceTypes is no longer supported; use serviceTypeIds instead',
                400,
                'LEGACY_SERVICE_TYPES_ALIAS',
                [{ field: 'serviceTypes', message: 'serviceTypes is no longer supported; use serviceTypeIds instead' }]
            );
        }

        const payload: PreparedPayload & Record<string, unknown> = {
            ...(!partial && { listingType }),
            categoryId: typeof source.categoryId === 'string' ? source.categoryId : undefined,
            brandId: typeof source.brandId === 'string' ? source.brandId : undefined,
            modelId: typeof source.modelId === 'string' ? source.modelId : undefined,
            screenSize: typeof source.screenSize === 'string' ? source.screenSize : undefined,
            title: typeof source.title === 'string' ? source.title : undefined,
            description: typeof source.description === 'string' ? source.description : undefined,
            price: typeof source.price === 'number' ? source.price : undefined,
            images: Array.isArray(source.images) ? source.images.filter((img): img is string => typeof img === 'string') : undefined,
            locationId: source.locationId,
            location: source.location && typeof source.location === 'object' ? source.location as Record<string, unknown> : undefined,
            sparePartIds: Array.isArray(source.spareParts) ? Array.from(new Set(source.spareParts.filter((part): part is string => typeof part === 'string'))) : undefined,
            isFree: typeof source.isFree === 'boolean' ? source.isFree : undefined,
            deviceCondition: (source.deviceCondition === 'power_on' || source.deviceCondition === 'power_off') ? source.deviceCondition : undefined,

            // Specialized Fields
            sparePartId: typeof source.sparePartId === 'string' ? source.sparePartId : undefined,
            serviceTypeIds: Array.isArray(source.serviceTypeIds) ? source.serviceTypeIds : undefined,
            businessId: source.businessId,
            sellerType: (source.sellerType === 'user' || source.sellerType === 'business') ? source.sellerType : undefined,
            attributes: source.attributes && typeof source.attributes === 'object' ? (source.attributes as Record<string, unknown>) : undefined,
        };

        if (!partial) {
            if (source.pendingBrandRequestId && !payload.brandId) payload.pendingBrandRequestId = source.pendingBrandRequestId;
            if (source.pendingModelRequestId && !payload.modelId) payload.pendingModelRequestId = source.pendingModelRequestId;
        }

        // Service specific fields normalization and extraction
        if (listingType === LISTING_TYPE.SERVICE) {
            if (typeof source.price === 'number' && source.priceMin === undefined) {
                source.priceMin = source.price;
            }
            if (typeof source.priceMin === 'number' && source.price === undefined) {
                source.price = source.priceMin;
            }
            payload.priceMin = typeof source.priceMin === 'number' ? source.priceMin : undefined;
            payload.priceMax = typeof source.priceMax === 'number' ? source.priceMax : undefined;
            payload.diagnosticFee = typeof source.diagnosticFee === 'number' ? source.diagnosticFee : undefined;
            payload.deviceType = typeof source.deviceType === 'string' ? source.deviceType : undefined;
        }

        if (payload.title) payload.title = sanitizePlainText(payload.title, 300);
        if (payload.description) {
            payload.description = sanitizePlainText(payload.description);
            if (payload.description.length < 20) throw new AppError('Description must be at least 20 characters.', 400);
        }

        await applyListingRequirements({ payload, source, context, listingType, partial, existing });

        if (payload.location) {
            // Require locationId for canonical enforcement
            const normalized = await normalizeLocation(payload.location, { requireLocationId: true });
            if (normalized) {
                payload.location = {
                    ...normalized,
                    coordinates: normalizeGeoPoint(normalized.coordinates)
                };
                payload.locationId = normalized.locationId || normalized.id;

                const canonicalId = toObjectIdString(payload.locationId);
                if (canonicalId) {
                    const path = await resolveLocationPathIds(canonicalId);
                    if (path.length > 0) payload.locationPath = path.map((entry) => entry.toString());
                }
            } else {
                throw new AppError('Valid location selection is required.', 400);
            }
        } else if (!partial) {
            throw new AppError('Location is required.', 400);
        }

        if (Array.isArray(payload.images) && payload.images.length > 0) {
            const rawImages = payload.images.filter((img): img is string => typeof img === 'string' && img.trim().length > 0);
            const deduplicatedImages = Array.from(new Set(rawImages));
            const targetAdId = adId || generateId();
            type ProcessedImage = { url: string; thumbnailUrl?: string; hash?: string };

            // folder path based on listingType
            let folder = 'ads';
            if (listingType === LISTING_TYPE.SERVICE) folder = 'services';
            else if (listingType === LISTING_TYPE.SPARE_PART) folder = 'spare-part-listings';

            const processed = (await processImages(deduplicatedImages, `${folder}/${targetAdId}`)) as ProcessedImage[];

            payload.images = sanitizeStoredImageUrls(processed.map((img) => img.url));
            payload.thumbnails = sanitizeStoredImageUrls(processed.map((img) => img.thumbnailUrl || img.url));

            const passedHashes = Array.isArray(source.imageHashes)
                ? (source.imageHashes as unknown[]).filter((h): h is string => typeof h === 'string' && h !== 'existing-url' && h.trim().length > 0)
                : [];

            payload.imageHashes = processed
                .filter((img) => payload.images?.includes(img.url))
                .map((img, idx) => (img.hash && img.hash !== 'existing-url' ? img.hash : (passedHashes[idx] ?? '')))
                .filter((h): h is string => typeof h === 'string' && h.trim().length > 0);

            if (processed.length > 0 && (!payload.images || payload.images.length === 0)) {
                throw new AppError('Image upload failed. Please retry.', 502);
            }
        }

        if (payload.title) {
            if (listingType === LISTING_TYPE.SPARE_PART) {
                const { generateUniqueSparePartSlug } = await import('./SparePartListingService');
                payload.seoSlug = await generateUniqueSparePartSlug(payload.title, adId);
            } else {
                payload.seoSlug = await generateUniqueSlugWithChecker(
                    payload.title,
                    async (candidate) => {
                        const count = await getListingRepository().count({
                            seoSlug: candidate,
                            idsNotIn: adId ? [adId] : undefined
                        });
                        return count > 0;
                    },
                    undefined
                );
            }
        }

        if (!partial) {
            payload.sellerId = context.sellerId;
            payload.createdAt = payload.updatedAt = new Date();

            // All listings enter the standard pending → moderation flow.
            const isLocalAutoApprove = isLocalAutoApproveEnabled();
            payload.status = (context.actor === 'ADMIN' || isLocalAutoApprove) ? LIFECYCLE_STATUS.LIVE : LIFECYCLE_STATUS.PENDING;
            payload.moderationStatus = (context.actor === 'ADMIN' || isLocalAutoApprove) ? 'auto_approved' : 'held_for_review';

            payload.isFree = payload.price === 0 || payload.isFree === true;
            payload.expiresAt = (context.actor === 'ADMIN' || isLocalAutoApprove) ? await computeActiveExpiry(listingType) : undefined;
        }

        if (partial) {
            for (const key of Object.keys(payload)) {
                if (payload[key] === undefined) delete payload[key];
            }
        }

        // --- Compute Lightweight Listing Quality Score ---
        if (listingType === LISTING_TYPE.SERVICE) {
            const { calculateServiceQuality } = await import('../../../../utils/serviceQuality');
            let merged: Record<string, unknown> = { ...payload };
            if (partial && adId) {
                const existing = await getListingRepository().findById(adId);
                if (existing) {
                    merged = {
                        ...existing,
                        ...payload,
                    };
                }
            }
            payload.listingQualityScore = calculateServiceQuality(merged, context.business ?? undefined);
        } else {
            payload.listingQualityScore = computeListingQualityScore(payload);
        }

        return payload;
    }
}
