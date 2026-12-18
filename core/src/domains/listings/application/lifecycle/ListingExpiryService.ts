import { getListingRepository } from '../../../../composition/listings';
import { LISTING_STATUS } from '@esparex/contracts';
import { ACTOR_TYPE } from '@esparex/contracts';
import { mutateStatusesBulk } from './StatusMutationService';
import { lifecycleEvents } from '../../../../events';
import { getStatusMatchCriteria } from '../../../../utils/statusQueryMapper';
import logger from '../../../../utils/logger';

export type ListingExpirySweepResult = {
    expiredCount: number;
    touchedCount: number;
    listingIds: string[];
};

export class ListingExpiryService {
    static async sweepExpiredSpotlights(now: Date = new Date()): Promise<number> {
        // Match expiry at write time so a concurrent renewal cannot be cleared.
        const count = await getListingRepository().updateMany(
            { isSpotlight: true, spotlightExpiredBefore: now, isDeleted: false },
            { isSpotlight: false }
        );
        if (count > 0) {
            const { getListingsCache } = await import('../../../../composition/listings');
            await getListingsCache().invalidateAdFeedCaches();
        }
        return count;
    }

    static async runSweep(now: Date = new Date()): Promise<ListingExpirySweepResult> {
        const liveCriteria = getStatusMatchCriteria(LISTING_STATUS.LIVE);
        const expiringListings = await getListingRepository().find({
            status: typeof liveCriteria === 'string' ? liveCriteria : liveCriteria,
            expiresAt: { $lte: now },
            isDeleted: false,
        });

        if (expiringListings.length === 0) {
            return {
                expiredCount: 0,
                touchedCount: 0,
                listingIds: [],
            };
        }

        const listingIds = expiringListings
            .map((doc) => doc.id)
            .filter((id) => id.length > 0);

        await getListingRepository().updateMany(
            { ids: listingIds },
            {
                isSpotlight: false,
                isChatLocked: true,
            }
        );

        const expiredCount = await mutateStatusesBulk(
            'ad',
            listingIds,
            LISTING_STATUS.EXPIRED,
            { type: ACTOR_TYPE.SYSTEM, id: 'listing_expiry_cron' },
            'Automated expiry'
        );

        await lifecycleEvents.dispatch('listing.expired.bulk', {
            count: expiredCount,
            listingIds,
            source: 'ListingExpiryService',
        });

        const { getListingsCache } = await import('../../../../composition/listings');
        await getListingsCache().invalidateAdFeedCaches();

        logger.info('[ListingExpiryService] Expiry sweep completed', {
            expiredCount,
            touchedCount: listingIds.length,
        });

        return {
            expiredCount,
            touchedCount: listingIds.length,
            listingIds,
        };
    }
}
