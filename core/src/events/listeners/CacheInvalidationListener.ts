import axios from 'axios';
import {
    LISTING_CACHE_TAG, REVALIDATE_PATH, REVALIDATE_SECRET_HEADER,
    revalidatePayloadSchema, revalidateResponseSchema,
} from '@esparex/contracts';
import { env } from '../../config/env';
import { getFrontendAppUrl, getFrontendInternalUrl } from '../../utils/appUrl';
import { CircuitBreaker } from '../../utils/resilience';
import logger from '../../utils/logger';
import { lifecycleEvents } from '../LifecycleEventDispatcher';

const timeoutMs = 3_000;
const breaker = new CircuitBreaker({
    name: 'nextjs_revalidation_webhook',
    failureThreshold: 3,
    cooldownMs: 30_000,
    timeoutMs,
});

async function revalidateListings() {
    const secret = env.INTERNAL_REVALIDATE_SECRET || env.REVALIDATE_SECRET;
    if (!secret?.trim()) {
        if (env.NODE_ENV === 'production') logger.error('Listing webhook credentials unavailable');
        return;
    }
    try {
        const destination = new URL(getFrontendInternalUrl());
        if (destination.protocol !== 'https:' || destination.origin !== new URL(getFrontendAppUrl()).origin ||
            destination.username || destination.password || destination.pathname !== '/' ||
            destination.search || destination.hash) {
            throw new Error('Untrusted webhook origin');
        }
        const endpoint = new URL(REVALIDATE_PATH, destination).href;
        const payload = revalidatePayloadSchema.parse({ tag: LISTING_CACHE_TAG });
        await breaker.execute(async () => {
            const signal = AbortSignal.timeout(timeoutMs);
            for (const retry of [false, true]) {
                try {
                    const response = await axios.post(endpoint, payload, {
                        headers: { [REVALIDATE_SECRET_HEADER]: secret }, maxRedirects: 0, timeout: timeoutMs, signal,
                    });
                    if (response.status !== 200 || !revalidateResponseSchema.parse(response.data).success) {
                        throw new Error('Revalidation rejected');
                    }
                    return;
                } catch (error) {
                    const transient = axios.isAxiosError(error) && (!error.response || error.response.status >= 500);
                    // Never pass an Axios error containing request credentials into the breaker.
                    if (retry || signal.aborted || !transient) throw new Error('Listing webhook failed');
                }
            }
        });
        logger.info('Listing cache revalidated by Next.js');
    } catch {
        logger.warn('Listing webhook unsuccessful, anonymous cache will revalidate on expiry');
    }
}

// Run after the owning transaction commits. Cache failures cannot roll back a listing.
export async function invalidateListing(id?: string) {
    try {
        const { getListingsCache } = await import('../../composition/listings');
        const cache = getListingsCache();
        const results = await Promise.allSettled([
            cache.invalidateAdFeedCaches(),
            ...(id ? [cache.invalidatePublicAdCache(id)] : []),
        ]);
        if (results.some(result => result.status === 'rejected')) logger.warn('Listing invalidation incomplete');
    } catch {
        logger.warn('Listing cache unavailable after commit');
    }
    void revalidateListings();
}

export const registerCacheInvalidationListener = () => {
    const invalidateBulk = async ({ count }: { count: number }) => {
        if (count > 0) await invalidateListing();
    };
    lifecycleEvents.on('ad.expired.bulk', invalidateBulk, 'CacheInvalidation_AdExpiredBulk');
    lifecycleEvents.on('ad.spotlight.expired', invalidateBulk, 'CacheInvalidation_AdSpotlightExpired');
};
