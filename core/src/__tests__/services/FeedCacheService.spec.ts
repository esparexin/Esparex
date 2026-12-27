import axios from 'axios';
import { randomUUID } from 'crypto';
import { LISTING_CACHE_TAG, REVALIDATE_PATH, REVALIDATE_SECRET_HEADER } from '@esparex/contracts';
import { env } from '../../config/env';
import { invalidateListing } from '../../events/listeners/CacheInvalidationListener';
import logger from '../../utils/logger';
import { readThroughListingCache } from '../../utils/redisCache/operations';
import { CACHE_KEYS, CACHE_TTLS, REDIS_PROBE_TIMEOUT_MS, buildDeterministicSearchCacheKey } from '../../utils/redisCache/constants';
import { client, onListingReconnect } from '../../utils/redisCache/config';
import { invalidateAdFeedCaches, listingCacheReady } from '../../utils/redisCache/invalidation';

jest.mock('../../utils/redisCache/config', () => ({
    isConnected: true, onListingReconnect: jest.fn(),
    client: { eval: jest.fn(), scan: jest.fn(), del: jest.fn() },
    cacheMetrics: { hits: 0, misses: 0, errors: 0 },
}));

import { buildHomeFeedCacheKey } from '../../domains/discovery/application/services/feed/FeedCacheService';

describe('FeedCacheService - Cache Key Isolation by Listing Type', () => {
    const baseRequest = {
        location: 'Hyderabad',
        radiusKm: 50,
        categoryId: 'cat-123',
    };

    it('generates distinct cache keys for all, ad, service, and spare_part', () => {
        const keyAll = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'all' }, null, 12);
        const keyAd = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'ad' }, null, 12);
        const keyService = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'service' }, null, 12);
        const keySparePart = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'spare_part' }, null, 12);

        expect(keyAll).toContain(':all:');
        expect(keyAd).toContain(':ad:');
        expect(keyService).toContain(':service:');
        expect(keySparePart).toContain(':spare_part:');

        // All 4 cache keys must be strictly unique to prevent cross-tab cache pollution
        const uniqueKeys = new Set([keyAll, keyAd, keyService, keySparePart]);
        expect(uniqueKeys.size).toBe(4);
    });

    it('defaults undefined listingType to all in cache key', () => {
        const keyUndefined = buildHomeFeedCacheKey({ ...baseRequest, listingType: undefined }, null, 12);
        const keyAll = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'all' }, null, 12);

        expect(keyUndefined).toBe(keyAll);
    });

    it('isolates cache keys across different locations for the same listingType', () => {
        const keyHydServices = buildHomeFeedCacheKey({ location: 'Hyderabad', listingType: 'service' }, null, 12);
        const keyPuneServices = buildHomeFeedCacheKey({ location: 'Pune', listingType: 'service' }, null, 12);

        expect(keyHydServices).not.toBe(keyPuneServices);
        expect(keyHydServices).toContain('hyderabad');
        expect(keyPuneServices).toContain('pune');
    });

    it('isolates cache keys across pagination cursors for the same listingType', () => {
        const cursorA = { createdAt: new Date('2026-03-21T00:00:00.000Z'), id: '654321654321654321654321', mode: 'compound' as const };
        const cursorB = { createdAt: new Date('2026-03-20T00:00:00.000Z'), id: '123456123456123456123456', mode: 'compound' as const };

        const keyPage1 = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'service' }, null, 12);
        const keyCursorA = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'service' }, cursorA, 12);
        const keyCursorB = buildHomeFeedCacheKey({ ...baseRequest, listingType: 'service' }, cursorB, 12);

        expect(keyPage1).not.toBe(keyCursorA);
        expect(keyCursorA).not.toBe(keyCursorB);
    });
});

describe('Listing cache coordination', () => {
    const execute = client.eval as jest.Mock;
    const key = buildHomeFeedCacheKey({ lat: 0, lng: 0 }, null, 12);
    beforeEach(() => execute.mockReset());
    afterEach(() => jest.useRealTimers());

    it('isolates geo, Unicode, pagination, category and typed search inputs', () => {
        const variants = [{}, { lat: 0, lng: 0 }, { lat: 0, lng: 1 }, { location: 'తెలుగు' },
            { location: 'हिन्दी' }, { locationId: 'a' }, { locationId: 'a', level: 'city' as const }];
        expect(new Set(variants.map(input => buildHomeFeedCacheKey(input, null, 12))).size).toBe(variants.length);
        expect(buildHomeFeedCacheKey({}, null, 12)).not.toBe(buildHomeFeedCacheKey({}, null, 20));
        const query = { category: 'a', q: 'b' };
        expect(buildDeterministicSearchCacheKey(query)).toBe(buildDeterministicSearchCacheKey({ q: 'b', category: 'a' }));
        expect(buildDeterministicSearchCacheKey({ q: ['a', 'b'] })).not.toBe(buildDeterministicSearchCacheKey({ q: 'a,b' }));
    });

    it('publishes only with the same lease and leaves a concurrent winner intact', async () => {
        execute.mockResolvedValueOnce(1).mockResolvedValueOnce(0).mockResolvedValueOnce('"new"');
        const build = jest.fn(async () => 'old');
        await expect(readThroughListingCache(key, 60, build)).resolves.toBe('new');
        const token = execute.mock.calls[0][4];
        expect(execute.mock.calls[1].slice(1)).toEqual([2, key, CACHE_KEYS.LISTING_REVISION, token, '"old"', 60, Math.max(CACHE_TTLS.SEARCH, CACHE_TTLS.HOME_FEED, CACHE_TTLS.TRENDING)]);
        expect(build).toHaveBeenCalledTimes(1);
    });

    it('releases only the owner lease after a query error', async () => {
        execute.mockResolvedValueOnce(1).mockResolvedValueOnce(1);
        const failed = jest.fn().mockRejectedValue(new Error('query'));
        await expect(readThroughListingCache(key, 60, failed)).rejects.toThrow('query');
        expect(execute.mock.calls[1].slice(1)).toEqual([2, key, CACHE_KEYS.LISTING_REVISION, execute.mock.calls[0][4]]);
        expect(failed).toHaveBeenCalledTimes(1);
    });

    it('waits for a peer and falls back without publishing on timeout', async () => {
        jest.useFakeTimers();
        execute.mockResolvedValueOnce(0).mockResolvedValueOnce('"peer"').mockResolvedValue(0);
        const build = jest.fn(async () => 'local');
        const peer = readThroughListingCache(key, 60, build);
        await jest.advanceTimersByTimeAsync(120);
        expect(await peer).toBe('peer');
        expect(build).not.toHaveBeenCalled();
        const fallback = readThroughListingCache(key, 60, build);
        await jest.advanceTimersByTimeAsync(1200);
        expect(await fallback).toBe('local');
        expect(build).toHaveBeenCalledTimes(1);
        expect(execute.mock.calls.every(call => call[0] === execute.mock.calls[0][0])).toBe(true);
    });

    it('recovers from read and publication failures without repeating the query', async () => {
        const error = new Error('redis');
        execute.mockRejectedValueOnce(error).mockResolvedValueOnce(1).mockRejectedValueOnce(error)
            .mockResolvedValueOnce('"recovered"');
        const build = jest.fn(async () => 'uncached');
        for (const value of ['uncached', 'uncached', 'recovered']) {
            await expect(readThroughListingCache(key, 60, build)).resolves.toBe(value);
        }
        expect(build).toHaveBeenCalledTimes(2);
    });

    it('bypasses a missed invalidation until the shared reconnect sweep completes', async () => {
        const connection = jest.requireMock('../../utils/redisCache/config');
        const replay = (onListingReconnect as jest.Mock).mock.calls[0][0];
        const scan = client.scan as jest.Mock;
        scan.mockResolvedValue(['0', []]);
        Object.assign(connection, { isConnected: false });
        await expect(invalidateAdFeedCaches()).rejects.toThrow('unavailable');
        Object.assign(connection, { isConnected: true });
        await Promise.all([replay(), replay()]);
        expect(client.del).toHaveBeenCalledWith(CACHE_KEYS.LISTING_REVISION);
        expect(listingCacheReady()).toBe(true);
        expect(scan.mock.calls.filter(call => call[2] === 'home_feed:*')).toHaveLength(1);
    });

    it.each(['scan', 'del'] as const)('reports %s failures and bounds retries', async command => {
        jest.useFakeTimers();
        (client.scan as jest.Mock).mockResolvedValue(['0', []]);
        (client[command] as jest.Mock).mockImplementation(() => new Promise(() => {}));
        const failure = expect(invalidateAdFeedCaches()).rejects.toThrow('incomplete');
        await jest.advanceTimersByTimeAsync(REDIS_PROBE_TIMEOUT_MS);
        await failure;
        expect(listingCacheReady()).toBe(false);
        expect(await readThroughListingCache(key, 60, async () => 'fresh')).toBe('fresh');
        expect(execute).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(REDIS_PROBE_TIMEOUT_MS);
        (client.del as jest.Mock).mockResolvedValue(1);
        (client.scan as jest.Mock).mockResolvedValue(['0', []]);
        await (onListingReconnect as jest.Mock).mock.calls[0][0]();
        expect(listingCacheReady()).toBe(true);
    });

    it('invalidates feed leases, search and trending results together', async () => {
        (client.scan as jest.Mock).mockImplementation(async (_cursor, _match, pattern) => ['0', [pattern]]);
        await invalidateAdFeedCaches();
        for (const pattern of ['home_feed:*', 'search:*', 'trending:*']) {
            expect(client.del).toHaveBeenCalledWith(pattern);
        }
    });
});

jest.mock('../../composition/listings', () => ({
    getListingsCache: () => ({ invalidateAdFeedCaches: jest.fn(), invalidatePublicAdCache: jest.fn() }),
}));
jest.mock('../../config/env', () => ({ env: { NODE_ENV: 'test' } }));

describe('Listing revalidation after commit', () => {
    const origin = 'https://frontend.invalid';
    const accepted = { status: 200, data: { success: true, revalidated: true, tag: LISTING_CACHE_TAG, path: '/' } };
    const settle = () => new Promise<void>(resolve => setImmediate(resolve));
    beforeEach(() => {
        Object.assign(env, { FRONTEND_URL: origin, FRONTEND_INTERNAL_URL: origin, INTERNAL_REVALIDATE_SECRET: randomUUID() });
    });
    afterEach(() => {
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it.each(['http://frontend.invalid', 'https://other.invalid', 'https://user@frontend.invalid'])(
        'does not send credentials to %s', async target => {
            const post = jest.spyOn(axios, 'post').mockResolvedValue(accepted);
            env.FRONTEND_INTERNAL_URL = target;
            await invalidateListing();
            expect(post).not.toHaveBeenCalled();
        });

    it('retries transient errors once with a shared deadline and never follows redirects', async () => {
        const post = jest.spyOn(axios, 'post')
            .mockRejectedValueOnce({ isAxiosError: true, response: { status: 503 } }).mockResolvedValue(accepted);
        await invalidateListing();
        await settle();
        expect(post).toHaveBeenCalledTimes(2);
        const [url, payload, config] = post.mock.calls[0];
        expect(url).toBe(origin + REVALIDATE_PATH);
        expect(payload).toEqual({ tag: LISTING_CACHE_TAG, path: '/' });
        expect(config?.maxRedirects).toBe(0);
        expect(config?.headers?.[REVALIDATE_SECRET_HEADER]).toBe(env.INTERNAL_REVALIDATE_SECRET);
        expect(config?.signal).toBe(post.mock.calls[1][2]?.signal);
    });

    it('does not retry rejected credentials or log a false success', async () => {
        const post = jest.spyOn(axios, 'post').mockRejectedValue({ isAxiosError: true, response: { status: 401 } });
        const info = jest.spyOn(logger, 'info');
        await invalidateListing();
        await settle();
        expect(post).toHaveBeenCalledTimes(1);
        expect(info).not.toHaveBeenCalledWith('Listing cache revalidated by Next.js');
    });

    it('completes the mutation independently and bounds webhook timeouts', async () => {
        jest.useFakeTimers();
        const post = jest.spyOn(axios, 'post').mockImplementation(() => new Promise(() => {}));
        const warn = jest.spyOn(logger, 'warn');
        await expect(invalidateListing()).resolves.toBeUndefined();
        await jest.advanceTimersByTimeAsync(post.mock.calls[0][2]!.timeout!);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining('webhook unsuccessful'));
    });
});
