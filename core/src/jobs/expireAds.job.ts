import logger from "../utils/logger";
import { expireBoosts } from "../domains/listings/application/lifecycle/AdStatusService";
import { ListingExpiryService } from "../domains/listings/application/lifecycle/ListingExpiryService";
import { runWithDistributedJobLock } from "../utils/distributedJobLock";

export const runExpireAdsJob = async () => {
    await runWithDistributedJobLock(
        'expire_ads_job',
        { ttlMs: 30 * 60 * 1000, throwOnUnavailable: true },
        async () => {
            const now = new Date();
            try {
                logger.info('Expire Ads Job started', { timestamp: now.toISOString() });
                const [expiry, boosts, spotlights] = await Promise.allSettled([
                    ListingExpiryService.runSweep(now),
                    expireBoosts(),
                    ListingExpiryService.sweepExpiredSpotlights(now)
                ]);
                if (expiry.status === 'rejected') throw expiry.reason;
                if (boosts.status === 'rejected') throw boosts.reason;
                if (spotlights.status === 'rejected') throw spotlights.reason;

                logger.info('Expire Ads Job completed', {
                    expiredCount: expiry.value.expiredCount,
                    touchedCount: expiry.value.touchedCount,
                    expiredBoostsCount: boosts.value,
                    expiredSpotlightsCount: spotlights.value
                });
            } catch (error) {
                logger.error('Expire Ads Job failed', {
                    error: error instanceof Error ? error.message : String(error)
                });
                throw error;
            }
        }
    );
};
