import { logger, RankingTelemetry, uuidv4 } from '../../../../../domains/listings/application/ad/_shared/adServiceBase';
import type { TelemetryAd } from './types';

// Ranking telemetry — sampled 5%
export async function recordRankingTelemetry(data: Record<string, unknown>[]) {
    if (Math.random() < 0.05 && data && data.length > 0) {
        setImmediate(() => {
            try {
                const eventId = uuidv4();
                const docs = (data as TelemetryAd[]).slice(0, 10).map((ad, index) => ({
                    eventId, adId: ad.id || ad._id, position: index + 1, rankScore: ad.rankScore || 0,
                    components: { qualityScore: ad.listingQualityScore || 0, distanceScore: ad.distanceScore || 0, freshnessScore: ad.freshnessScore || 0, popularityScore: ad.popularityScore || 0, sellerTrust: ad.sellerTrustSnapshot || 50 }
                }));
                RankingTelemetry.insertMany(docs).catch((err: Error) => logger.warn('Failed to insert ranking telemetry', { error: err.message }));
            } catch (error: unknown) { logger.warn('Ranking telemetry error', { error: error instanceof Error ? error.message : String(error) }); }
        });
    }
}
