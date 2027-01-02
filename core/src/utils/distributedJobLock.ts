import { randomUUID } from 'crypto';
import redisClient from '../config/redis';
import logger from './logger';
import { isRedisLockCapable, renewWhileOwned, recordSchedulerLockMetric, releaseLock } from './schedulerLockClient';

type DistributedLockOptions = {
    ttlMs: number;
    lockKey?: string;
    failOpen?: boolean;
    throwOnUnavailable?: boolean;
};

export const runWithDistributedJobLock = async <T>(
    jobName: string,
    options: DistributedLockOptions,
    runner: () => Promise<T>
): Promise<T | undefined> => {
    const lockKey = options.lockKey || `scheduler:lock:${jobName}`;
    const client: unknown = redisClient;
    const unavailable = () => {
        logger.warn('Redis lock unavailable', { jobName });
        if (options.throwOnUnavailable) throw new Error('Redis lock unavailable');
        return options.failOpen === true ? runner() : undefined;
    };
    if (!isRedisLockCapable(client)) return unavailable();

    const token = randomUUID();
    try {
        const acquired = await client.set(lockKey, token, 'PX', options.ttlMs, 'NX');
        if (acquired !== 'OK') {
            await recordSchedulerLockMetric(client, jobName, 'skipped');
            return undefined;
        }
    } catch {
        await recordSchedulerLockMetric(client, jobName, 'acquire_error');
        return unavailable();
    }

    const stop = renewWhileOwned(client, lockKey, token, options.ttlMs);
    try {
        void recordSchedulerLockMetric(client, jobName, 'acquired');
        return await runner();
    } finally {
        stop();
        await releaseLock(client, lockKey, token);
    }
};
