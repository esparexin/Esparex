import type { ClientSession } from 'mongoose';
import { getListingRepository } from '../../../../composition/listings';
import { ListingFilter } from '../../../../domains/listings';
import { LISTING_STATUS } from '@esparex/contracts';
import { logDuplicateDetection } from './DuplicateEventLog';
import { type DuplicatePayload, toObjectIdString, buildDuplicateFingerprint } from './DuplicateFingerprint';

export { type DuplicatePayload, buildDuplicateFingerprint } from './DuplicateFingerprint';
export { logDuplicateEvent } from './DuplicateEventLog';
export type DuplicateLookupResult = {
    id: string;
    status: string;
};

export type CrossUserDuplicateRisk = {
    score: number;
    matchedAdId?: string;
    reason: string;
    details: Record<string, unknown>;
};

export interface SelfDuplicateQuery {
    sellerId: string; categoryId: string; locationId?: string; price?: number;
    brandId?: string; modelId?: string; excludeAdId?: string;
    session?: ClientSession; listingType?: string;
}

export interface DuplicateCheckResult {
    isDuplicate: boolean;
    riskScore: number;
    matchedAdId?: string;
    reason?: string;
}

export const findExistingSelfDuplicate = async (
    query: SelfDuplicateQuery
): Promise<DuplicateLookupResult | null> => {
    const {
        sellerId, categoryId, locationId, price,
        brandId, modelId, excludeAdId, session, listingType
    } = query;

    if (!locationId) return null;

    const mongoQuery: Record<string, unknown> = {
        sellerId: sellerId,
        status: { $in: [LISTING_STATUS.LIVE, 'pending'] },
        isDeleted: { $ne: true },
        categoryId: categoryId,
        locationId,
        listingType: listingType || 'ad',
    };

    if (typeof price === 'number' && Number.isFinite(price) && price > 0) {
        const priceMargin = price * 0.1;
        mongoQuery.price = { $gte: price - priceMargin, $lte: price + priceMargin };
    }

    if (brandId) mongoQuery.brandId = brandId;
    if (modelId) mongoQuery.modelId = modelId;
    if (excludeAdId) mongoQuery._id = { $ne: excludeAdId };
    if (session) mongoQuery.session = session;

    const doc = await getListingRepository().findOne(mongoQuery as ListingFilter);
    if (doc) {
        logDuplicateDetection({
            level: 'info',
            event: 'duplicate_detected',
            message: 'self-duplicate collision during precise check',
            context: {
                sellerId,
                categoryId,
                locationId,
                price,
                brandId,
                modelId,
                listingType,
                matchedAdId: doc.id,
                matchedAdStatus: doc.status,
            }
        });
        return { id: doc.id, status: doc.status };
    }
    return null;
};

export const assessCrossUserDuplicateRisk = async (
    payload: DuplicatePayload,
    sellerId: string,
    payloadImageHashes: string[],
    session?: ClientSession
): Promise<CrossUserDuplicateRisk> => {
    const categoryId = toObjectIdString(payload.categoryId);
    const locationId = toObjectIdString(payload.location?.locationId);
    const price = typeof payload.price === 'number' ? payload.price : undefined;

    if (!categoryId || !locationId || !price) {
        return { score: 0, reason: 'Incomplete payload for cross-user duplicate check', details: {} };
    }

    const priceMargin = price * 0.1;
    const priceRange = { $gte: price - priceMargin, $lte: price + priceMargin };

    const validImageHashes = (payloadImageHashes || []).filter(
        (h) => typeof h === 'string' && h.trim().length > 0 && h !== 'existing-url' && h !== 'dev-hash' && h !== 'invalid'
    );

    const query: Record<string, unknown> = {
        categoryId,
        locationId,
        price: priceRange,
        status: { $in: [LISTING_STATUS.LIVE, 'pending'] },
        sellerId: { $ne: sellerId },
        ...(validImageHashes.length > 0 ? { imageHashes: { $in: validImageHashes } } : {}),
    };
    if (session) query.session = session;

    const potentialMatches = await getListingRepository().findWithLimit(query as ListingFilter, { createdAt: -1 }, 5);

    if (potentialMatches.length === 0) {
        return { score: 0, reason: 'No cross-user duplicates detected', details: {} };
    }

    const firstMatch = potentialMatches[0];
    const matchScore = 40 + (validImageHashes.length > 0 ? 40 : 0);

    return {
        score: Math.min(matchScore, 80),
        matchedAdId: firstMatch.id,
        reason: 'Similar listings found from other sellers',
        details: { matchCount: potentialMatches.length, imageHashMatch: validImageHashes.length > 0, priceRange },
    };
};

/**
 * AdDuplicateService
 * Handles high-concurrency duplicate detection and risk assessment.
 */
export class AdDuplicateService {
    static async checkDuplicate(
        payload: DuplicatePayload,
        sellerId: string,
        imageHashes: string[] = [],
        session?: ClientSession
    ): Promise<DuplicateCheckResult> {
        // 1. Direct Self Image Duplicate Check
        const validHashes = (imageHashes || []).filter(
            (h) => typeof h === 'string' && h.trim().length > 0 && h !== 'existing-url' && h !== 'dev-hash' && h !== 'invalid'
        );
        if (validHashes.length > 0) {
            const selfImageQuery: Record<string, unknown> = {
                sellerId,
                imageHashes: { $in: validHashes },
                status: { $in: [LISTING_STATUS.LIVE, LISTING_STATUS.PENDING] },
                isDeleted: { $ne: true },
            };
            if (session) selfImageQuery.session = session;
            const selfImageMatch = await getListingRepository().findOne(selfImageQuery as ListingFilter);
            if (selfImageMatch) {
                return { isDuplicate: true, riskScore: 100, matchedAdId: selfImageMatch.id, reason: 'Existing active listing detected with identical photo.' };
            }
        }

        // 2. Precise Self-Duplicate Check
        const selfDuplicate = payload.categoryId
            ? await findExistingSelfDuplicate({
                sellerId,
                categoryId: String(payload.categoryId),
                locationId: payload.location?.locationId ? String(payload.location.locationId) : undefined,
                price: typeof payload.price === 'number' ? payload.price : undefined,
                brandId: payload.brandId ? String(payload.brandId) : undefined,
                modelId: payload.modelId ? String(payload.modelId) : undefined,
                session,
                listingType: payload.listingType
            })
            : null;

        if (selfDuplicate) {
            logDuplicateDetection({ level: 'info', event: 'duplicate_detected', message: 'self-duplicate collision', context: { sellerId, matchedAdId: selfDuplicate.id } });
            return { isDuplicate: true, riskScore: 100, matchedAdId: selfDuplicate.id, reason: 'Existing active listing detected for this user.' };
        }

        // 3. Fingerprint Check
        const fingerprint = buildDuplicateFingerprint(payload, sellerId);
        if (fingerprint) {
            const query: Record<string, unknown> = {
                duplicateFingerprint: fingerprint,
                status: { $in: [LISTING_STATUS.LIVE, LISTING_STATUS.PENDING] },
                isDeleted: { $ne: true },
            };
            if (session) query.session = session;

            const fingerprintMatch = await getListingRepository().findOne(query as ListingFilter);
            if (fingerprintMatch) {
                logDuplicateDetection({ level: 'info', event: 'duplicate_detected', message: 'fingerprint collision', context: { fingerprint, sellerId, matchedAdId: fingerprintMatch.id } });
                return { isDuplicate: true, riskScore: 90, matchedAdId: fingerprintMatch.id, reason: 'Duplicate fingerprint detected.' };
            }
        }

        // 4. Cross-User Risk Assessment
        const crossUserRisk = await assessCrossUserDuplicateRisk(payload, sellerId, imageHashes, session);
        return { isDuplicate: crossUserRisk.score > 70, riskScore: crossUserRisk.score, matchedAdId: crossUserRisk.matchedAdId, reason: crossUserRisk.reason };
    }
}
