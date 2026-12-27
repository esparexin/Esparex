import { env } from '../../../../config/env';
import { HomeFeedResponse } from "@esparex/contracts";
import logger from '../../../../utils/logger';
import { CACHE_TTLS, readThroughListingCache } from '../../../../utils/redisCache';

// Leaf Services
import { 
    HomeFeedRequest, 
    parseCursor, 
    HomeFeedCursor 
} from './feed/FeedCursorService';
import { buildHomeFeedCacheKey } from './feed/FeedCacheService';
import { buildHomeFeed } from './feed/FeedQueryService';

// Re-export core types for backward compatibility in controllers
export type { HomeFeedRequest, HomeFeedCursor };

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 48;

const normalizePositiveInt = (value: unknown, fallback: number): number => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return Math.floor(parsed);
};

const loadFeed = async (input: HomeFeedRequest, onHit?: () => void): Promise<HomeFeedResponse> => {
    const limit = Math.min(MAX_LIMIT, Math.max(1, normalizePositiveInt(input.limit, DEFAULT_LIMIT)));
    const parsedCursor = parseCursor(input.cursor);
    const cacheKey = buildHomeFeedCacheKey(input, parsedCursor, limit);
    const startedAt = Date.now();

    const result = await readThroughListingCache(cacheKey, CACHE_TTLS.HOME_FEED,
        () => buildHomeFeed(input, limit, parsedCursor), onHit);
    const durationMs = Date.now() - startedAt;
    if (durationMs > 2000) logger.warn('Home feed generation exceeded 2s target', { durationMs });
    return result;
};

export const getHomeFeedAds = (input: HomeFeedRequest = {}) => loadFeed(input);

/**
 * Proactive Cache Warmup logic
 */
export const warmHomeFeedCache = async () => {
    const startedAt = Date.now();
    const limit = DEFAULT_LIMIT;
    let warmedKeys = 0;
    let skippedKeys = 0;

    const getWarmLocationInputs = (): string[] => {
        const raw = env.HOME_FEED_WARM_LOCATIONS;
        return raw ? raw.split(',').map(s => s.trim()).filter(Boolean) : [];
    };

    // 1. Warm Global Page 1 & 2
    const globalRequest: HomeFeedRequest = { limit };
    const globalPageOne = await getHomeFeedAds(globalRequest);
    warmedKeys += 1;

    if (globalPageOne.nextCursor) {
        await getHomeFeedAds({ ...globalRequest, cursor: globalPageOne.nextCursor });
        warmedKeys += 1;
    }

    // 2. Warm Top Locations
    const locations = getWarmLocationInputs();
    for (const location of locations) {
        let hit = false;
        await loadFeed({ location, limit }, () => { hit = true; });
        if (hit) skippedKeys += 1;
        else warmedKeys += 1;
    }

    const durationMs = Date.now() - startedAt;
    logger.info('Home feed warmup completed', { warmedKeys, skippedKeys, durationMs });

    return { warmedKeys, skippedKeys, durationMs };
};
