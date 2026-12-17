import { normalizeAdStatus } from '@/lib/status/statusNormalization';
import { toSafeImageSrc } from '@/lib/image/imageUrl';
import { OBJECT_ID_PATTERN, extractId } from './listingIdNormalizer';
import { normalizeListingGeo } from './listingGeoNormalizer';
import { type UserListing } from './listingViews';

export function normalizeImageUrl(url: string): string {
    const normalized = toSafeImageSrc(url, '').trim();
    if (!normalized) return normalized;
    try {
        const parsed = new URL(normalized);
        if (parsed.hostname !== 'placehold.co') return normalized;
        const parts = parsed.pathname.split('/').filter(Boolean);
        if (parts.length === 0) return normalized;
        const hasExplicitFormat = parts.length >= 2 && ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(parts[1]!.toLowerCase());
        if (hasExplicitFormat) return normalized;
        parsed.pathname = `/${parts[0]}/png`;
        return parsed.toString();
    } catch { return normalized; }
}

export function toListingSchemaCompatible(data: unknown): unknown {
    if (!data || typeof data !== 'object') return data;
    const record = { ...(data as Record<string, unknown>) };
    const normalizedId = extractId(record.id) ?? extractId(record._id);
    if (normalizedId) record.id = normalizedId;
    if (record.createdAt instanceof Date) record.createdAt = record.createdAt.toISOString();
    if (record.updatedAt instanceof Date) record.updatedAt = record.updatedAt.toISOString();

    const toDisplayLabel = (value: unknown): string | undefined => {
        if (typeof value !== 'string' && typeof value !== 'number') return undefined;
        const normalized = String(value).trim();
        return normalized && !OBJECT_ID_PATTERN.test(normalized) ? normalized : undefined;
    };

    const normalizeReferenceIdField = (
        idKey: "categoryId" | "brandId" | "modelId" | "businessId"
    ) => {
        const normalizedRefId = extractId(record[idKey]);
        if (normalizedRefId) {
            record[idKey] = normalizedRefId;
            return;
        }
        delete record[idKey];
    };

    const normalizeHydratedNameField = (
        canonicalKey: "categoryName" | "brandName" | "modelName",
        legacyKey: "category" | "brand" | "model"
    ) => {
        const canonicalValue = toDisplayLabel(record[canonicalKey]);

        if (canonicalValue) {
            record[canonicalKey] = canonicalValue;
        } else {
            delete record[canonicalKey];
        }

        delete record[legacyKey];
    };

    const rawSellerId = record.sellerId;
    const normalizedSellerId = extractId(rawSellerId);
    if (normalizedSellerId) record.sellerId = normalizedSellerId;
    else delete record.sellerId;
    delete record.userId;

    if (record.verified === undefined && rawSellerId && typeof rawSellerId === 'object') {
        const sellerRecord = rawSellerId as Record<string, unknown>;
        if (typeof sellerRecord.isVerified === 'boolean') {
            record.verified = sellerRecord.isVerified;
        }
    }

    normalizeReferenceIdField("categoryId");
    normalizeReferenceIdField("brandId");
    normalizeReferenceIdField("modelId");
    normalizeReferenceIdField("businessId");

    normalizeHydratedNameField("categoryName", "category");
    normalizeHydratedNameField("brandName", "brand");
    normalizeHydratedNameField("modelName", "model");

    record.location = normalizeListingGeo(record.location);

    if (Array.isArray(record.sparePartsSnapshot)) {
        record.sparePartsSnapshot = record.sparePartsSnapshot
            .map((item) => {
                if (!item || typeof item !== 'object') return null;
                const rec = item as Record<string, unknown>;
                const id = extractId(rec._id) ?? extractId(rec.id);
                const name = typeof rec.name === 'string' ? rec.name.trim() : '';
                if (!id || !name) return null;
                const brand = typeof rec.brand === 'string' && rec.brand.trim() ? rec.brand.trim() : undefined;
                return {
                    _id: id,
                    id,
                    name,
                    ...(brand ? { brand } : {}),
                };
            })
            .filter(Boolean);
    }

    if (Array.isArray(record.sparePartIds)) {
        record.sparePartIds = record.sparePartIds
            .map(extractId)
            .filter((id): id is string => typeof id === 'string' && id.length > 0);
    }

    if (Array.isArray(record.spareParts)) {
        record.spareParts = record.spareParts
            .map((part) => {
                if (typeof part === 'string') return part;
                if (part && typeof part === 'object') {
                    const rec = part as Record<string, unknown>;
                    const id = extractId(rec.id) ?? extractId(rec._id);
                    return {
                        ...rec,
                        ...(id ? { id, _id: id } : {}),
                    };
                }
                return null;
            })
            .filter(Boolean);
    }

    return record;
}

export function coerceListingFallback(data: unknown): UserListing {
    const record = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    const id = extractId(record.id) ?? extractId(record._id) ?? '';
    const title = typeof record.title === 'string' ? record.title : '';
    const description = typeof record.description === 'string' ? record.description : '';
    const price = typeof record.price === 'number' ? record.price : (typeof record.price === 'string' ? Number(record.price) : 0);
    const createdAt = typeof record.createdAt === 'string' ? record.createdAt : (record.createdAt instanceof Date ? record.createdAt.toISOString() : new Date(0).toISOString());

    const rawLocation = (record.location && typeof record.location === 'object' && !Array.isArray(record.location))
        ? (record.location as Record<string, unknown>)
        : {};

    const fallbackLocation = {
        city: typeof rawLocation.city === 'string' ? rawLocation.city : "",
        state: typeof rawLocation.state === 'string' ? rawLocation.state : undefined,
        country: typeof rawLocation.country === 'string' ? rawLocation.country : undefined,
    };

    const sparePartIds = Array.isArray(record.sparePartIds)
        ? record.sparePartIds.map(extractId).filter((pId): pId is string => typeof pId === 'string' && pId.length > 0)
        : undefined;

    const fallbackListingType =
        record.listingType === 'ad' || record.listingType === 'service' || record.listingType === 'spare_part'
            ? record.listingType
            : undefined;

    const sparePartsSnapshot = Array.isArray(record.sparePartsSnapshot)
        ? record.sparePartsSnapshot
            .map((item) => {
                if (!item || typeof item !== 'object') return null;
                const rec = item as Record<string, unknown>;
                const pId = extractId(rec._id) ?? extractId(rec.id);
                const name = typeof rec.name === 'string' ? rec.name : '';
                const brand = typeof rec.brand === 'string' ? rec.brand : undefined;
                if (!pId || !name) return null;
                return { _id: pId, id: pId, name, brand };
            })
            .filter((item): item is NonNullable<typeof item> => Boolean(item))
        : undefined;

    return {
        id, title, description,
        price: Number.isFinite(price) ? price : 0,
        images: Array.isArray(record.images) ? record.images.filter((img): img is string => typeof img === 'string').map(normalizeImageUrl) : [],
        location: fallbackLocation,
        status: normalizeAdStatus(typeof record.status === 'string' ? record.status : 'pending'),
        sellerId: extractId(record.sellerId) ?? '',
        createdAt,
        ...(fallbackListingType ? { listingType: fallbackListingType } : {}),
        updatedAt: typeof record.updatedAt === 'string' ? record.updatedAt : (record.updatedAt instanceof Date ? record.updatedAt.toISOString() : undefined),
        views: typeof record.views === 'number' ? record.views : 0,
        spareParts: Array.isArray(record.spareParts) ? (record.spareParts as (string | Record<string, unknown>)[]) : undefined,
        sparePartIds,
        sparePartsSnapshot,
        categoryId: extractId(record.categoryId),
        categoryName: typeof record.categoryName === 'string' ? record.categoryName : undefined,
        brandId: extractId(record.brandId),
        brandName: typeof record.brandName === 'string' ? record.brandName : undefined,
        modelId: extractId(record.modelId),
        modelName: typeof record.modelName === 'string' ? record.modelName : undefined,
        deviceCondition: (record.deviceCondition === 'power_on' || record.deviceCondition === 'power_off') ? record.deviceCondition : undefined,
        warranty: typeof record.warranty === 'string' ? record.warranty : undefined,
        sparePartId: extractId(record.sparePartId),
    } as UserListing;
}
