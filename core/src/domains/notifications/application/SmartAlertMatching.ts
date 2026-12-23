import SmartAlert from '../../../models/SmartAlert';
import { getListingRepository } from '../../../composition/listings';
import AlertDeliveryLog from '../../../models/AlertDeliveryLog';
import type { Types } from 'mongoose';
import logger from '../../../utils/logger';
import { buildGeoNearStage } from '../../../utils/mongoGeoUtils';
import { getCache, setCache } from '../../../utils/redisCache';
import crypto from 'crypto';
import { SMART_ALERT_BATCH_SIZE, isAlertDue, buildSmartAlertQuery, matchesAlertKeywords } from './SmartAlertMatchUtils';

interface MatchableAlert {
    _id: Types.ObjectId;
    userId: Types.ObjectId;
    name: string;
    notificationChannels?: string[];
    distanceFromAd?: number;
    expiresAt?: Date | string;
    criteria?: Record<string, unknown>;
}

// P3: AdMatchCriteria + match helpers live in ./SmartAlertMatchUtils (single owner).

// P3: query/keyword builders live in ./SmartAlertMatchUtils (single owner).

/**
 * Find Smart Alerts that match the area of a newly created Ad.
 *
 * Logic:
 * 1. Alerts store { coordinates: [lng, lat], radiusKm: N }
 * 2. Ad location is [adLng, adLat]
 * 3. Match: Distance(Alert, Ad) <= Alert.radiusKm
 *
 * Results are cached per (lat, lng, criteria) for 60 seconds to prevent
 * repeated $geoNear aggregations on sequential ad activations.
 */
export const findMatchingGeoAlerts = async (
    adCoords: [number, number],
    criteria: Record<string, unknown>
) => {
    if (!adCoords || adCoords.length !== 2) return [];

    const [adLng, adLat] = adCoords;

    // Deterministic cache key from coords + criteria
    const criteriaHash = crypto
        .createHash('sha1')
        .update(JSON.stringify(criteria))
        .digest('hex')
        .substring(0, 12);
    const cacheKey = `smartAlerts:dated:${adLat.toFixed(4)}:${adLng.toFixed(4)}:${criteriaHash}`;

    const cached = await getCache<MatchableAlert[]>(cacheKey);
    if (cached) {
        logger.debug('Smart alert cache hit', { cacheKey });
        return cached.filter(alert => !isAlertDue(alert.expiresAt));
    }

    // SSOT: SmartAlert has its own schema keys under `criteria.*`.
    const geoQuery = buildSmartAlertQuery(criteria || {});

    // Use aggregation to find nearest alerts and filter by their specific radius
    const matchingAlerts = await SmartAlert.aggregate<MatchableAlert>([
        buildGeoNearStage({
            lng: adLng,
            lat: adLat,
            key: 'coordinates',
            radiusKm: 500, // Hard limit 500km to optimize index usage
            distanceField: 'distanceFromAd',
            query: geoQuery
        }),
        {
            // Filter: distance <= radiusKm * 1000
            $match: {
                $expr: {
                    $lte: ['$distanceFromAd', { $multiply: ['$radiusKm', 1000] }]
                }
            }
        },
        {
            $project: {
                userId: 1,
                name: 1,
                notificationChannels: 1,
                distanceFromAd: 1,
                expiresAt: 1,
                criteria: 1
            }
        }
    ]);

    const filteredByKeywords = matchingAlerts.filter((alert) =>
        !isAlertDue(alert.expiresAt) && matchesAlertKeywords(alert.criteria?.keywords, criteria?.keywords)
    );

    await setCache(cacheKey, filteredByKeywords, 60);
    return filteredByKeywords;
};

export const processAdForAlerts = async (adId: string | Types.ObjectId) => {
    try {
        const ad = await getListingRepository().findById(adId.toString());

        if (!ad) {
            logger.warn(`[AlertMatch] Could not process alerts: Ad ${String(adId)} not found`);
            return;
        }

        if (!ad.location || !ad.location.coordinates || ad.location.coordinates.length !== 2) {
            logger.error('REGRESSION: Ad missing valid coordinates for smart alerts matching', {
                adId: ad.id,
                status: ad.status,
                hasLocation: !!ad.location,
                hasCoords: !!ad.location?.coordinates
            });
            return;
        }

        const adCoords: [number, number] = [ad.location.coordinates[0], ad.location.coordinates[1]]; // [lng, lat]

        // Pass full ad as criteria to find exact matches + parent-path matches
        const locationParentIds: string[] = Array.isArray(ad.locationPath)
            ? ad.locationPath.map((id: unknown) => String(id))
            : [];

        const matches = await findMatchingGeoAlerts(adCoords, {
            categoryId: ad.categoryId?.toString(),
            brandId: ad.brandId?.toString(),
            modelId: ad.modelId?.toString(),
            locationId: ad.location.locationId?.toString(),
            locationParentIds,
            price: ad.price,
            minPrice: ad.price,
            maxPrice: ad.price,
            keywords: `${ad.title || ''} ${ad.description || ''}`.trim()
        });

        if (matches.length > 0) {
            logger.info('[AlertMatch] Found matching smart alerts for new ad', { count: matches.length, adId: ad.id });

            // --- DUPLICATE GUARD: Filter out already delivered alerts ---
            const matchIds = matches.map(m => m._id);
            const alreadyDelivered = await AlertDeliveryLog.find({
                adId: ad.id,
                alertId: { $in: matchIds }
            } as Record<string, unknown>).distinct('alertId');
            const filteredMatches = matches.filter(m => !alreadyDelivered.some(id => id.toString() === m._id.toString()));
            if (filteredMatches.length === 0) return;

            for (let i = 0; i < filteredMatches.length; i += SMART_ALERT_BATCH_SIZE) {
                const batch = filteredMatches.slice(i, i + SMART_ALERT_BATCH_SIZE)
                    .filter(alert => !isAlertDue(alert.expiresAt));
                if (!batch.length) continue;
                const { NotificationIntent } = await import('../domain/NotificationIntent');
                const { NotificationDispatcher } = await import('./NotificationDispatcher');

                const intents = batch.map(match => {
                    const channels = Array.isArray(match.notificationChannels) && match.notificationChannels.length > 0 ? match.notificationChannels : ['push', 'in-app'];
                    return NotificationIntent.fromSmartAlert({ userId: match.userId.toString(), alertName: match.name, adId: ad.id, alertId: match._id.toString(), channels });
                });

                await NotificationDispatcher.bulkDispatch(intents, { shadowDispatch: false });
                const records = batch.map(m => ({ alertId: m._id, userId: m.userId, adId: ad.id, deliveredAt: new Date() }));
                await AlertDeliveryLog.insertMany(records, { ordered: false }).catch((err: Error) => logger.warn('[SmartAlert] Duplicate delivery log ignored', { error: err.message }));
                logger.info('[AlertMatch] Processed batch of smart alert NotificationIntents via Dispatcher', { count: batch.length, totalRemaining: filteredMatches.length - (i + batch.length) });
            }
        }

    } catch (error) {
        logger.error('Error processing smart alerts', { error: error instanceof Error ? error.message : String(error) });
    }
};
