import logger from './logger';

export type RedisLockClient = {
    status?: string;
    set?: (...args: Array<string | number>) => Promise<string | null>;
    eval?: (...args: Array<string | number>) => Promise<number>;
    get?: (key: string) => Promise<string | null>;
    del?: (...keys: string[]) => Promise<number>;
    incr?: (key: string) => Promise<number>;
    expire?: (key: string, seconds: number) => Promise<number>;
};

const READY_STATES = new Set(['ready', 'connect']);

export const hasCommand = <K extends keyof RedisLockClient>(
    client: RedisLockClient,
    key: K
): client is RedisLockClient & Required<Pick<RedisLockClient, K>> =>
    typeof client[key] === 'function';

export const isRedisLockCapable = (client: RedisLockClient): boolean => {
    if (!hasCommand(client, 'set')) return false;
    if (!client.status) return true;
    return READY_STATES.has(client.status);
};

export const releaseLock = async (
    client: RedisLockClient,
    lockKey: string,
    token: string
) => {
    try {
        if (hasCommand(client, 'eval')) {
            await client.eval(
                'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("DEL", KEYS[1]) else return 0 end',
                1,
                lockKey,
                token
            );
            return;
        }

        if (hasCommand(client, 'get') && hasCommand(client, 'del')) {
            const ownerToken = await client.get(lockKey);
            if (ownerToken === token) {
                await client.del(lockKey);
            }
        }
    } catch (error) {
        logger.warn('Failed to release distributed scheduler lock', {
            lockKey,
            error: error instanceof Error ? error.message : String(error),
        });
    }
};

export const recordSchedulerLockMetric = async (
    client: RedisLockClient,
    jobName: string,
    event: 'acquired' | 'skipped' | 'acquire_error' | 'release_error'
) => {
    if (!hasCommand(client, 'incr') || !hasCommand(client, 'expire')) return;

    const dayBucket = new Date().toISOString().slice(0, 10);
    const metricKey = `scheduler:metrics:lock:${jobName}:${event}:${dayBucket}`;
    try {
        await client.incr(metricKey);
        await client.expire(metricKey, 8 * 24 * 60 * 60);
    } catch (error) {
        logger.debug('Failed to write scheduler lock metric', {
            jobName,
            event,
            metricKey,
            error: error instanceof Error ? error.message : String(error),
        });
    }
};
