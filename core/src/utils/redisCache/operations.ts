import { CACHE_KEYS, CACHE_TTLS } from './constants';
import { listingCacheReady } from './invalidation';
import { randomUUID } from 'crypto';
import { withTimeout, sleep } from '../operationTimeout';
import { client, isConnected, isHighMemoryPressure, cacheMetrics } from './config';

export const getCache = async <T>(key: string): Promise<T | null> => {
    if (!isConnected) return null;
    try { const data = await client.get(key); if (data) { cacheMetrics.hits++; return JSON.parse(data) as T; } }
    catch { cacheMetrics.errors++; }
    cacheMetrics.misses++;
    return null;
};

const effectiveTtl = (ttl: number) => isHighMemoryPressure
    ? Math.max(1, Math.floor(ttl / 2)) : Math.max(1, ttl);

export const setCache = async (key: string, value: unknown, ttlSeconds: number = 3600): Promise<boolean> => {
    if (!isConnected) return false;
    const finalTTL = effectiveTtl(ttlSeconds);
    try { await client.set(key, JSON.stringify(value), 'EX', finalTTL); return true; }
    catch { cacheMetrics.errors++; return false; }
};

export const getMultiCache = async <T>(keys: string[]): Promise<(T | null)[]> => {
    if (!isConnected || keys.length === 0) return keys.map(() => null);
    try {
        const results = await client.mget(...keys);
        return results.map(data => {
            if (data) { cacheMetrics.hits++; try { return JSON.parse(data) as T; } catch { return null; } }
            cacheMetrics.misses++; return null;
        });
    } catch { cacheMetrics.errors++; return keys.map(() => null); }
};

export const setMultiCache = async (entries: { key: string; value: unknown }[], ttlSeconds: number = 3600): Promise<boolean> => {
    if (!isConnected || entries.length === 0) return false;
    try { const p = client.pipeline(); entries.forEach(e => p.set(e.key, JSON.stringify(e.value), 'EX', ttlSeconds)); await p.exec(); return true; }
    catch { cacheMetrics.errors++; return false; }
};

export const delCache = async (key: string): Promise<boolean> => {
    if (!isConnected) return false;
    try { await client.del(key); return true; }
    catch { cacheMetrics.errors++; return false; }
};

const BUILD_WAIT_MS = 1200;
const BUILD_POLL_MS = 120;
const BUILD_LEASE_SECONDS = 5;

// A shared revision fences other processes even when a pattern scan fails.
// Each data key still owns its independent lease. No revision means a cold miss.
const READ_OR_RESERVE = `
local revision = redis.call('GET', KEYS[2])
if not revision then
    if ARGV[1] == '' then return 0 end
    revision = ARGV[1]
    redis.call('SET', KEYS[2], revision, 'EX', ARGV[3])
end
local value = redis.call('GET', KEYS[1])
if value and string.sub(value, 1, #revision) == revision then
    local body = string.sub(value, #revision + 1)
    if string.sub(body, 1, 1) == '!' then return 0 end
    return body
end
if ARGV[1] == '' then return 0 end
redis.call('SET', KEYS[1], revision .. ARGV[1], 'EX', ARGV[2])
return 1`;

const FINISH_RESERVATION = `
local revision = redis.call('GET', KEYS[2])
if not revision or redis.call('GET', KEYS[1]) ~= revision .. ARGV[1] then return 0 end
if not ARGV[2] then return redis.call('DEL', KEYS[1]) end
redis.call('EXPIRE', KEYS[2], ARGV[4])
return redis.call('SET', KEYS[1], revision .. ARGV[2], 'EX', ARGV[3])`;

const revisionTtl = Math.max(CACHE_TTLS.HOME_FEED, CACHE_TTLS.SEARCH, CACHE_TTLS.TRENDING);
const reserve = (key: string, token: string) =>
    client.eval(READ_OR_RESERVE, 2, key, CACHE_KEYS.LISTING_REVISION, token, BUILD_LEASE_SECONDS, revisionTtl);

export async function readThroughListingCache<T>(
    key: string, ttlSeconds: number, build: () => Promise<T>, onHit?: () => void
): Promise<T> {
    if (!listingCacheReady()) return build();
    const token = `!${randomUUID()}`;
    const deadline = Date.now() + BUILD_WAIT_MS;
    let owner = false;
    try {
        while (listingCacheReady() && Date.now() < deadline) {
            const value = await withTimeout(
                reserve(key, token),
                deadline - Date.now(), 'Listing reservation'
            );
            if (typeof value === 'string') {
                const result = JSON.parse(value) as T;
                cacheMetrics.hits++;
                onHit?.();
                return result;
            }
            owner = value === 1;
            if (owner || value !== 0) break;
            await sleep(Math.min(BUILD_POLL_MS, deadline - Date.now()));
        }
    } catch {
        cacheMetrics.errors++;
    }
    cacheMetrics.misses++;
    if (!owner) return build();

    let lostLease = false;
    let result: T;
    let built = false;
    try {
        result = await build();
        built = true;
    } finally {
        try {
            const args = built ? [JSON.stringify(result!), effectiveTtl(ttlSeconds), revisionTtl] : [];
            const published = await withTimeout(client.eval(FINISH_RESERVATION, 2, key, CACHE_KEYS.LISTING_REVISION, token, ...args),
                BUILD_WAIT_MS, 'Listing publication');
            lostLease = published === 0;
        } catch {
            cacheMetrics.errors++;
        }
    }
    // An invalidation or new lease overtook the query. Refresh once, without writing.
    if (lostLease) {
        try {
            const winner = await withTimeout(reserve(key, ''), BUILD_WAIT_MS, 'Listing refresh');
            if (typeof winner === 'string') {
                const fresh = JSON.parse(winner) as T;
                onHit?.();
                return fresh;
            }
        } catch { cacheMetrics.errors++; }
        return build();
    }
    return result;
}
