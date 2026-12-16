import { env } from '../config/env';

type TimedSample = {
    timestamp: number;
    value: number;
};

type ApiSample = {
    timestamp: number;
    durationMs: number;
    statusCode: number;
};

export type SloState = {
    breached: boolean;
    lastUpdatedAt: string | null;
    lastBreachAt: string | null;
    lastRecoveryAt: string | null;
    latestValue: number | null;
};

export interface SloThresholdConfig {
    apiLatencyMs: number;
    apiErrorRateRatio: number;
    queueDelayMs: number;
    dbResponseMs: number;
    evaluationWindowMs: number;
    apiMinSamples: number;
    dbMinSamples: number;
    queueMinSamples: number;
}

export const thresholds: SloThresholdConfig = {
    apiLatencyMs: env.RELIABILITY_API_LATENCY_THRESHOLD_MS ?? 750,
    apiErrorRateRatio: env.RELIABILITY_HIGH_ERROR_RATE_THRESHOLD ?? 0.15,
    queueDelayMs: env.RELIABILITY_QUEUE_DELAY_THRESHOLD_MS ?? 60_000,
    dbResponseMs: env.RELIABILITY_DB_RESPONSE_THRESHOLD_MS ?? 250,
    evaluationWindowMs: env.RELIABILITY_SLO_WINDOW_MS ?? 60_000,
    apiMinSamples: env.RELIABILITY_SLO_API_MIN_SAMPLES ?? (env.RELIABILITY_ERROR_RATE_MIN_REQUESTS ?? 100),
    dbMinSamples: env.RELIABILITY_SLO_DB_MIN_SAMPLES ?? 30,
    queueMinSamples: env.RELIABILITY_SLO_QUEUE_MIN_SAMPLES ?? 3,
};

export const RECOVERY_HYSTERESIS_RATIO = env.RELIABILITY_SLO_RECOVERY_HYSTERESIS_RATIO ?? 0.9;

export const apiSamples: ApiSample[] = [];

export const dbSamples: TimedSample[] = [];

export const queueDelaySamples = new Map<string, TimedSample[]>();

export const queueLatestDelay = new Map<string, number>();

export const sloState: Record<'apiLatency' | 'apiErrorRate' | 'queueDelay' | 'dbResponse', SloState> = {
    apiLatency: { breached: false, lastUpdatedAt: null, lastBreachAt: null, lastRecoveryAt: null, latestValue: null },
    apiErrorRate: { breached: false, lastUpdatedAt: null, lastBreachAt: null, lastRecoveryAt: null, latestValue: null },
    queueDelay: { breached: false, lastUpdatedAt: null, lastBreachAt: null, lastRecoveryAt: null, latestValue: null },
    dbResponse: { breached: false, lastUpdatedAt: null, lastBreachAt: null, lastRecoveryAt: null, latestValue: null },
};

export const pruneWindow = <T extends { timestamp: number }>(samples: T[], now: number): void => {
    const cutoff = now - thresholds.evaluationWindowMs;
    while (samples.length > 0 && samples[0] && samples[0].timestamp < cutoff) {
        samples.shift();
    }
};

export const percentile = (values: number[], p: number): number => {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.max(0, Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[index] || 0;
};

export const updateSloState = (key: keyof typeof sloState, value: number): void => {
    const target = sloState[key];
    target.latestValue = value;
    target.lastUpdatedAt = new Date().toISOString();
};
