import { env } from '../config/env';

type WindowCounter = {
    count: number;
    resetAt: number;
};

export const apiUsageWindowMs = env.RELIABILITY_API_USAGE_SPIKE_WINDOW_MS ?? 60_000;

export const apiUsageThreshold = env.RELIABILITY_API_USAGE_SPIKE_THRESHOLD ?? 300;

export const rateLimitAbuseThreshold = env.RELIABILITY_RATE_LIMIT_ABUSE_THRESHOLD ?? 25;

export const repeatedFailureThreshold = env.RELIABILITY_REPEATED_FAILURE_THRESHOLD ?? 20;

export const repeatedFailureWindowMs = env.RELIABILITY_REPEATED_FAILURE_WINDOW_MS ?? 300_000;

export const otpAbuseWindowMs = 10 * 60_000;

export const otpAbuseThreshold = 8;

export const apiUsageCounters = new Map<string, WindowCounter>();

export const rateLimitCounters = new Map<string, WindowCounter>();

export const otpCounters = new Map<string, WindowCounter>();

export const repeatedFailureCounters = new Map<string, WindowCounter>();

const MAX_COUNTER_KEYS = 10_000;

export const incrementWindowCounter = (
    map: Map<string, WindowCounter>,
    key: string,
    windowMs: number,
): number => {
    const now = Date.now();
    if (map.size > MAX_COUNTER_KEYS) {
        for (const [entryKey, entry] of map.entries()) {
            if (now > entry.resetAt) {
                map.delete(entryKey);
            }
        }
    }
    const existing = map.get(key);
    if (!existing || now > existing.resetAt) {
        map.set(key, { count: 1, resetAt: now + windowMs });
        return 1;
    }
    existing.count += 1;
    map.set(key, existing);
    return existing.count;
};
