import { toSafeImageSrc } from '@/lib/image/imageUrl';
import { OBJECT_ID_PATTERN, extractId } from './listingIdNormalizer';
import { normalizeListingGeo } from './listingGeoNormalizer';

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

    // Validate snapshots before projecting them. Filtering malformed entries
    // here would turn an invalid dependency into an apparently empty list.
    return record;
}
