import Redis, { type RedisOptions } from 'ioredis';
import logger from '../utils/logger';
import { env } from './env';
import { getRedisConnectionOptions, getRedisRuntimeConfig } from './redisRuntime';

const redisRuntime = getRedisRuntimeConfig();

const redisConnectionOptions = getRedisConnectionOptions();

const redisHost = redisRuntime.host;

const redisPort = redisRuntime.port;

const redisDb = redisRuntime.db;

export const redisPassword = redisRuntime.password;

export const redisUrl = redisRuntime.redisUrl;

const REDIS_CONNECT_TIMEOUT_MS = env.NODE_ENV === 'production' ? 10_000 : 2_000;

const REDIS_COMMAND_TIMEOUT_MS = env.NODE_ENV === 'production' ? 8_000 : 2_000;

const REDIS_MAX_RETRY_DELAY_MS = 30_000;

const REDIS_INITIAL_RETRY_DELAY_MS = 250;

const REDIS_RETRY_LOG_INTERVAL = 5;

export type RedisClientRole = 'app' | 'pub' | 'sub' | 'bull' | 'worker' | 'health';

export const roleReconnectCounts = new Map<RedisClientRole, number>();

const roleLastReadyAt = new Map<RedisClientRole, string | null>();

const roleLastError = new Map<RedisClientRole, string | null>();

const getRetryDelay = (attempt: number): number =>
    Math.min(
        REDIS_INITIAL_RETRY_DELAY_MS * Math.pow(2, Math.max(0, attempt - 1)),
        REDIS_MAX_RETRY_DELAY_MS
    );

export const sanitizeRedisUrl = (value: string): string => value.replace(/:[^:@]+@/, ':****@');

export const validateRedisUrl = (urlValue: string): void => {
    const parsed = new URL(urlValue);
    if (!['redis:', 'rediss:'].includes(parsed.protocol)) {
        throw new Error(`Invalid REDIS_URL protocol: ${parsed.protocol}`);
    }
};

const getSentinelOptions = () => {
    const sentinelMaster = process.env.REDIS_SENTINEL_MASTER;
    const sentinelHosts = process.env.REDIS_SENTINEL_HOSTS;
    if (!sentinelMaster || !sentinelHosts) return {};
    const sentinels = sentinelHosts.split(',').map(h => {
        const [host, port] = h.trim().split(':');
        return { host, port: Number(port) || 26379 };
    });
    return { name: sentinelMaster, sentinels };
};

export const baseRoleOptions = (role: RedisClientRole): RedisOptions => ({
    ...redisConnectionOptions,
    ...getSentinelOptions(),
    maxRetriesPerRequest: role === 'app' && env.NODE_ENV !== 'production' ? 0 : null,
    enableOfflineQueue: role === 'pub' || role === 'sub',
    enableReadyCheck: true,
    connectTimeout: REDIS_CONNECT_TIMEOUT_MS,
    commandTimeout: REDIS_COMMAND_TIMEOUT_MS,
    lazyConnect: false,
    keepAlive: 10000,
    family: 4,
    maxLoadingRetryTime: REDIS_MAX_RETRY_DELAY_MS,
    tls: redisUrl.startsWith('rediss://') ? {} : undefined,
    retryStrategy(times) {
        const delay = getRetryDelay(times);
        if (times === 1 || times % REDIS_RETRY_LOG_INTERVAL === 0) {
            logger.warn('[REDIS_RETRY] Reconnecting to Redis', {
                role,
                attempt: times,
                delayMs: delay
            });
        }
        roleReconnectCounts.set(role, (roleReconnectCounts.get(role) || 0) + 1);
        return delay;
    },
    reconnectOnError(err) {
        const code = (err as NodeJS.ErrnoException).code;
        if (code === 'EPERM' || code === 'EACCES') {
            logger.error('[REDIS_RECONNECT] Permission error from Redis socket', {
                role,
                code,
                message: err.message,
            });
            return true;
        }
        if (code === 'ETIMEDOUT' || code === 'ECONNRESET') {
            logger.warn('[REDIS_RECONNECT] Transient Redis network failure', {
                role,
                code,
                message: err.message
            });
            return true;
        }
        return false;
    }
});

export const attachRoleTelemetry = (role: RedisClientRole, client: Redis): Redis => {
    roleLastReadyAt.set(role, null);
    roleLastError.set(role, null);

    client.on('connect', () => {
        logger.info('Redis connected', {
            role,
            host: redisHost,
            port: redisPort,
            db: redisDb,
        });
    });

    client.on('error', (err) => {
        const message = err.message;
        roleLastError.set(role, message);
        logger.error('Redis connection error', {
            role,
            code: (err as NodeJS.ErrnoException).code,
            error: message
        });
    });

    client.on('close', () => {
        logger.warn('Redis connection closed', { role });
    });

    client.on('ready', () => {
        const now = new Date().toISOString();
        roleLastReadyAt.set(role, now);
        roleLastError.set(role, null);
        logger.info('Redis client ready', { role });
    });

    return client;
};
