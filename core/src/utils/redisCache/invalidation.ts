import { CACHE_KEYS, CACHE_NAMESPACES, REDIS_PROBE_TIMEOUT_MS } from './constants';
import { clearCachePattern } from './scan';
import { cacheMetrics, client, isConnected, onListingReconnect, shouldDisableRedis } from './config';
import { withTimeout } from '../operationTimeout';

export async function invalidatePlansWallet(userId: string): Promise<void> {
    try {
        await client.del(CACHE_KEYS.plansWallet(userId));
    } catch {
        cacheMetrics.errors++;
    }
}

const feedPatterns = [
    `${CACHE_NAMESPACES.HOME_FEED}:*`, 'spotlight:*', 'feed:*:home:*', `${CACHE_NAMESPACES.TRENDING}:*`,
    `${CACHE_NAMESPACES.ADS_HOME}:*`, `${CACHE_NAMESPACES.SEARCH}:*`,
];
const publicPrefix = 'ad:public:';

// One pending sweep covers arbitrarily many writes during an outage. A later
// mutation must never be acknowledged by a sweep that started before it.
let missed = 0;
let recovery: Promise<void> | undefined;
let retryAfter = 0;

async function purge(patterns: string[], key: string) {
    const deadline = Date.now() + REDIS_PROBE_TIMEOUT_MS;
    if (!isConnected) throw new Error('Redis unavailable during listing invalidation');
    const results = await Promise.allSettled([
        withTimeout(() => client.del(key), REDIS_PROBE_TIMEOUT_MS, 'Listing invalidation'),
        ...patterns.map(pattern => clearCachePattern(pattern, { deadline })),
    ]);
    if (results.some(result => result.status === 'rejected')) throw new Error('Listing invalidation incomplete');
}

async function recover() {
    if (!missed || !isConnected || recovery) return recovery;
    const revision = missed;
    recovery = purge([...feedPatterns, `${publicPrefix}*`], CACHE_KEYS.LISTING_REVISION)
        .then(() => { if (revision === missed) missed = 0; })
        .catch(() => { cacheMetrics.errors++; })
        .finally(() => {
            retryAfter = Date.now() + REDIS_PROBE_TIMEOUT_MS;
            recovery = undefined;
        });
    return recovery;
}

onListingReconnect(recover);

export function listingCacheReady() {
    if (missed && Date.now() >= retryAfter) void recover();
    return isConnected && !missed;
}

async function invalidate(patterns: string[], key: string) {
    if (shouldDisableRedis) return;
    try {
        await purge(patterns, key);
    } catch (error) {
        cacheMetrics.errors++;
        missed++;
        void recover();
        throw error;
    }
}

export const invalidateAdFeedCaches = () => invalidate(feedPatterns, CACHE_KEYS.LISTING_REVISION);

export const invalidatePublicAdCache = async (adId: string | { toString(): string }): Promise<void> => {
    const id = String(adId ?? '').trim();
    if (id) await invalidate([], publicPrefix + id);
};

export const invalidateLocationCaches = async (): Promise<void> => {
    await clearCachePattern('location:search:city:*');
};
