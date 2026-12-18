import { isObjectIdInstance } from '../../../../utils/idUtils';
import type mongoose from 'mongoose';
import { createHash } from 'crypto';
import { logDuplicateDetection } from './DuplicateEventLog';

// ─────────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────────
export type DuplicatePayload = {
    categoryId?: string | mongoose.Types.ObjectId;
    brandId?: string | mongoose.Types.ObjectId;
    modelId?: string | mongoose.Types.ObjectId;
    price?: number;
    condition?: string;
    screenSize?: string;
    deviceCondition?: string;
    images?: string[];
    listingType?: string;
    location?: {
        locationId?: string | mongoose.Types.ObjectId;
        city?: string;
        state?: string;
        coordinates?: {
            coordinates?: [number, number];
        };
    };
};

// ─────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────
export const toObjectIdString = (value: unknown): string | undefined => {
    if (isObjectIdInstance(value)) return value.toString();
    if (typeof value === 'string') return value.trim() || undefined;
    if (typeof value === 'number') return String(value).trim() || undefined;
    if (value && typeof value === 'object' && (('_id' in value) || ('id' in value))) {
        const candidate = (value as Record<string, unknown>)._id ?? (value as Record<string, unknown>).id;
        return typeof candidate === 'string' ? candidate.trim() || undefined : typeof candidate === 'number' ? String(candidate).trim() || undefined : undefined;
    }
    return undefined;
};

const normalizeToken = (value: unknown): string =>
    typeof value !== 'string' ? '' : value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

const normalizeNumericToken = (value: unknown): string => {
    const val = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(val) ? String(val) : '';
};

const buildPriceRangeBucket = (value: unknown): string => {
    const numericPrice = Number(normalizeNumericToken(value));
    if (!Number.isFinite(numericPrice) || numericPrice < 0) return '';
    const bucketSize = 500;
    const lowerBound = Math.floor(numericPrice / bucketSize) * bucketSize;
    return `${lowerBound}-${lowerBound + bucketSize - 1}`;
};

const buildLocationRadiusToken = (payload: DuplicatePayload): string => {
    const locationId = toObjectIdString(payload.location?.locationId);
    if (locationId) return locationId.toLowerCase();
    const cityToken = normalizeToken(payload.location?.city);
    const stateToken = normalizeToken(payload.location?.state);
    const lng = payload.location?.coordinates?.coordinates?.[0];
    const lat = payload.location?.coordinates?.coordinates?.[1];
    const roundedLng = typeof lng === 'number' && Number.isFinite(lng) ? lng.toFixed(2) : '';
    const roundedLat = typeof lat === 'number' && Number.isFinite(lat) ? lat.toFixed(2) : '';
    return [cityToken, stateToken, roundedLng, roundedLat].filter(Boolean).join(':');
};

// ─────────────────────────────────────────────────
// CORE LOGIC
// ─────────────────────────────────────────────────
export const buildDuplicateFingerprint = (
    payload: DuplicatePayload,
    sellerId: string
): string | undefined => {
    let resolvedCondition: string | undefined;
    switch (payload.listingType?.toLowerCase()) {
        case 'mobile':
        case 'tablet':
            resolvedCondition = payload.deviceCondition;
            break;
        case 'tv':
        case 'display':
            resolvedCondition = payload.screenSize;
            break;
        default:
            resolvedCondition = payload.condition;
            break;
    }

    const normalizedFields = {
        sellerId: normalizeToken(sellerId),
        category: normalizeToken(toObjectIdString(payload.categoryId)),
        brand: normalizeToken(toObjectIdString(payload.brandId)),
        model: normalizeToken(toObjectIdString(payload.modelId)),
        condition: normalizeToken(resolvedCondition),
        priceRange: buildPriceRangeBucket(payload.price),
        locationRadius: buildLocationRadiusToken(payload),
    };

    if (!normalizedFields.sellerId || !normalizedFields.category || !normalizedFields.priceRange || !normalizedFields.locationRadius) {
        logDuplicateDetection({
            level: 'debug',
            event: 'self_duplicate_skipped',
            message: 'insufficient fields to build fingerprint',
            context: {
                sellerId: normalizedFields.sellerId || '(missing)',
                category: normalizedFields.category || '(missing)',
                priceRange: normalizedFields.priceRange || '(missing)',
                locationRadius: normalizedFields.locationRadius || '(missing)',
            }
        });
        return undefined;
    }

    const fingerprintBase = [
        `type:${normalizeToken(payload.listingType || 'ad')}`,
        `seller:${normalizedFields.sellerId}`,
        `category:${normalizedFields.category}`,
        `brand:${normalizedFields.brand || 'na'}`,
        `model:${normalizedFields.model || 'na'}`,
        `condition:${normalizedFields.condition || 'na'}`,
        `priceRange:${normalizedFields.priceRange}`,
        `locationRadius:${normalizedFields.locationRadius}`,
    ].join('|');

    const fingerprint = createHash('sha256').update(fingerprintBase).digest('hex').substring(0, 16);

    logDuplicateDetection({
        level: 'debug',
        event: 'fingerprint_generated',
        context: { fingerprint, fingerprintBase, normalizedFields }
    });

    return fingerprint;
};
