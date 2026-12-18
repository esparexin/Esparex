import { apiSamples, dbSamples, queueDelaySamples, queueLatestDelay, type SloThresholdConfig, thresholds, type SloState, sloState } from './sloState';
import { evaluateApiLatencySlo, evaluateApiErrorRateSlo } from './apiSlo';
import { evaluateDbResponseSlo, evaluateQueueDelaySlo } from './dependencySlo';

export { type SloThresholdConfig } from './sloState';
export const recordApiRequestSample = (durationMs: number, statusCode: number): void => {
    apiSamples.push({ timestamp: Date.now(), durationMs, statusCode });
    void evaluateApiLatencySlo();
    void evaluateApiErrorRateSlo();
};

export const recordDbResponseSample = (latencyMs: number): void => {
    dbSamples.push({ timestamp: Date.now(), value: latencyMs });
    void evaluateDbResponseSlo();
};

export const recordQueueDelaySample = (queueName: string, delayMs: number): void => {
    const now = Date.now();
    const series = queueDelaySamples.get(queueName) || [];
    series.push({ timestamp: now, value: delayMs });
    queueDelaySamples.set(queueName, series);
    queueLatestDelay.set(queueName, delayMs);
    void evaluateQueueDelaySlo();
};

export const getSloThresholdConfig = (): SloThresholdConfig => ({ ...thresholds });

export const getSloSnapshot = (): {
    thresholds: SloThresholdConfig;
    state: Record<'apiLatency' | 'apiErrorRate' | 'queueDelay' | 'dbResponse', SloState>;
    queueDelayByQueue: Record<string, number>;
} => {
    return {
        thresholds: getSloThresholdConfig(),
        state: {
            apiLatency: { ...sloState.apiLatency },
            apiErrorRate: { ...sloState.apiErrorRate },
            queueDelay: { ...sloState.queueDelay },
            dbResponse: { ...sloState.dbResponse },
        },
        queueDelayByQueue: Object.fromEntries(queueLatestDelay.entries()),
    };
};
