import logger from './logger';

export type RedisLockClient = {
    status?: string;
    set?: (...args: Array<string | number>) => Promise<string | null>;
    eval?: (...args: Array<string | number>) => Promise<number>;
    incr?: (key: string) => Promise<number>;
    expire?: (key: string, seconds: number) => Promise<number>;
};

const hasCommand = <K extends keyof RedisLockClient>(
    client: RedisLockClient,
    key: K
): client is RedisLockClient & Required<Pick<RedisLockClient, K>> =>
    typeof client[key] === 'function';

type LockClient = RedisLockClient & Required<Pick<RedisLockClient, 'set' | 'eval'>>;

export const isRedisLockCapable = (client: unknown): client is LockClient =>
    typeof client === 'object' && client !== null && 'status' in client && client.status === 'ready' &&
    'set' in client && typeof client.set === 'function' && 'eval' in client && typeof client.eval === 'function';

export const renewWhileOwned = (client: LockClient, key: string, token: string, ttl: number) => {
    let stopped = false;
    const delay = Math.max(1, Math.floor(ttl / 3));
    const renew = async () => {
        try {
            const extended = await client.eval(
                'if redis.call("GET", KEYS[1]) == ARGV[1] then return redis.call("PEXPIRE", KEYS[1], ARGV[2]) else return 0 end',
                1, key, token, ttl
            );
            if (stopped) return;
            if (extended !== 1) {
                logger.warn('Scheduler lease ownership lost');
                return;
            }
            timer = setTimeout(renew, delay);
        } catch {
            if (!stopped) logger.warn('Scheduler lease renewal failed');
        }
    };
    let timer = setTimeout(renew, delay);
    return () => {
        stopped = true;
        clearTimeout(timer);
    };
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
        }
    } catch {
        logger.warn('Failed to release distributed scheduler lock');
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
