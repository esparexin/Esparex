import { pruneWindow, apiSamples, thresholds, percentile, updateSloState, sloState, RECOVERY_HYSTERESIS_RATIO } from './sloState';
import { emitSloBreach, emitSloRecovery } from './sloAlerts';

export const evaluateApiLatencySlo = async (): Promise<void> => {
    const now = Date.now();
    pruneWindow(apiSamples, now);
    if (apiSamples.length < thresholds.apiMinSamples) return;

    const p95Latency = percentile(apiSamples.map((sample) => sample.durationMs), 95);
    updateSloState('apiLatency', p95Latency);

    const target = sloState.apiLatency;
    const breachThreshold = thresholds.apiLatencyMs;
    const recoveryThreshold = breachThreshold * RECOVERY_HYSTERESIS_RATIO;
    const isBreached = target.breached
        ? p95Latency > recoveryThreshold
        : p95Latency > breachThreshold;

    if (!target.breached && isBreached) {
        target.breached = true;
        target.lastBreachAt = new Date().toISOString();
        await emitSloBreach(
            'SLO_API_LATENCY_BREACH',
            'API p95 latency exceeded SLO threshold',
            {
                p95LatencyMs: p95Latency,
                thresholdMs: breachThreshold,
                recoveryThresholdMs: recoveryThreshold,
                samples: apiSamples.length,
                windowMs: thresholds.evaluationWindowMs,
            },
            'high'
        );
        return;
    }

    if (target.breached && !isBreached) {
        target.breached = false;
        target.lastRecoveryAt = new Date().toISOString();
        await emitSloRecovery('SLO_API_LATENCY_RECOVERED', 'API p95 latency recovered within SLO', {
            p95LatencyMs: p95Latency,
            thresholdMs: breachThreshold,
            samples: apiSamples.length,
            windowMs: thresholds.evaluationWindowMs,
        });
    }
};

export const evaluateApiErrorRateSlo = async (): Promise<void> => {
    const now = Date.now();
    pruneWindow(apiSamples, now);
    if (apiSamples.length < thresholds.apiMinSamples) return;

    const errors = apiSamples.filter((sample) => sample.statusCode >= 500).length;
    const errorRate = errors / Math.max(1, apiSamples.length);
    updateSloState('apiErrorRate', errorRate);

    const target = sloState.apiErrorRate;
    const breachThreshold = thresholds.apiErrorRateRatio;
    const recoveryThreshold = breachThreshold * RECOVERY_HYSTERESIS_RATIO;
    const isBreached = target.breached
        ? errorRate > recoveryThreshold
        : errorRate > breachThreshold;

    if (!target.breached && isBreached) {
        target.breached = true;
        target.lastBreachAt = new Date().toISOString();
        await emitSloBreach(
            'SLO_API_ERROR_RATE_BREACH',
            'API error rate exceeded SLO threshold',
            {
                errorRate,
                thresholdRatio: breachThreshold,
                recoveryThresholdRatio: recoveryThreshold,
                requests: apiSamples.length,
                errors,
                windowMs: thresholds.evaluationWindowMs,
            },
            'critical'
        );
        return;
    }

    if (target.breached && !isBreached) {
        target.breached = false;
        target.lastRecoveryAt = new Date().toISOString();
        await emitSloRecovery('SLO_API_ERROR_RATE_RECOVERED', 'API error rate recovered within SLO', {
            errorRate,
            thresholdRatio: breachThreshold,
            requests: apiSamples.length,
            errors,
            windowMs: thresholds.evaluationWindowMs,
        });
    }
};
