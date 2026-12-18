import { randomUUID } from 'crypto';
import redisClient from '../config/redis';
import logger from './logger';
import { type RedisLockClient, isRedisLockCapable, hasCommand, recordSchedulerLockMetric, releaseLock } from './schedulerLockClient';

type DistributedLockOptions = {
    ttlMs: number;
    lockKey?: string;
    failOpen?: boolean;
};

export const runWithDistributedJobLock = async <T>(
    jobName: string,
    options: DistributedLockOptions,
    runner: () => Promise<T>
): Promise<T | undefined> => {
    const lockKey = options.lockKey || `scheduler:lock:${jobName}`;
    const failOpen = options.failOpen !== false;
    const rawClient: unknown = redisClient;
    const client = rawClient as RedisLockClient;

    if (!isRedisLockCapable(client)) {
        logger.warn('Redis lock unavailable for scheduler job', {
            jobName,
            lockKey,
            redisStatus: client.status || 'unknown',
            failOpen,
        });
        if (failOpen) {
            return runner();
        }
        return undefined;
    }

    const token = randomUUID();
    if (!hasCommand(client, 'set')) {
        logger.warn('Redis lock command unavailable for scheduler job', {
            jobName,
            lockKey,
            failOpen,
        });
        if (failOpen) {
            return runner();
        }
        return undefined;
    }

    try {
        const acquired = await client.set(lockKey, token, 'PX', options.ttlMs, 'NX');
        if (acquired !== 'OK') {
            await recordSchedulerLockMetric(client, jobName, 'skipped');
            logger.debug('Scheduler lock is already held; skipping run', {
                jobName,
                lockKey,
            });
            return undefined;
        }
        await recordSchedulerLockMetric(client, jobName, 'acquired');
    } catch (error) {
        await recordSchedulerLockMetric(client, jobName, 'acquire_error');
        logger.warn('Failed to acquire scheduler lock', {
            jobName,
            lockKey,
            error: error instanceof Error ? error.message : String(error),
            failOpen,
        });
        if (failOpen) {
            return runner();
        }
        return undefined;
    }

    try {
        return await runner();
    } finally {
        await releaseLock(client, lockKey, token);
    }
};

export default runWithDistributedJobLock;
