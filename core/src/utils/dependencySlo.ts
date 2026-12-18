import { pruneWindow, dbSamples, thresholds, percentile, updateSloState, sloState, RECOVERY_HYSTERESIS_RATIO, queueDelaySamples } from './sloState';
import { emitSloBreach, emitSloRecovery } from './sloAlerts';

export const evaluateDbResponseSlo = async (): Promise<void> => {
    const now = Date.now();
    pruneWindow(dbSamples, now);
    if (dbSamples.length < thresholds.dbMinSamples) return;

    const p95Latency = percentile(dbSamples.map((sample) => sample.value), 95);
    updateSloState('dbResponse', p95Latency);

    const target = sloState.dbResponse;
    const breachThreshold = thresholds.dbResponseMs;
    const recoveryThreshold = breachThreshold * RECOVERY_HYSTERESIS_RATIO;
    const isBreached = target.breached
        ? p95Latency > recoveryThreshold
        : p95Latency > breachThreshold;

    if (!target.breached && isBreached) {
        target.breached = true;
        target.lastBreachAt = new Date().toISOString();
        await emitSloBreach('SLO_DB_RESPONSE_BREACH', 'Database probe latency exceeded SLO threshold', {
            p95LatencyMs: p95Latency,
            thresholdMs: breachThreshold,
            recoveryThresholdMs: recoveryThreshold,
            samples: dbSamples.length,
            windowMs: thresholds.evaluationWindowMs,
        });
        return;
    }

    if (target.breached && !isBreached) {
        target.breached = false;
        target.lastRecoveryAt = new Date().toISOString();
        await emitSloRecovery('SLO_DB_RESPONSE_RECOVERED', 'Database probe latency recovered within SLO', {
            p95LatencyMs: p95Latency,
            thresholdMs: breachThreshold,
            samples: dbSamples.length,
            windowMs: thresholds.evaluationWindowMs,
        });
    }
};

export const evaluateQueueDelaySlo = async (): Promise<void> => {
    const now = Date.now();
    let worstQueue = '';
    let worstDelayMs = 0;
    let qualifyingSamples = 0;

    for (const [queueName, samples] of queueDelaySamples.entries()) {
        pruneWindow(samples, now);
        if (samples.length < thresholds.queueMinSamples) continue;
        qualifyingSamples += 1;
        const p95Delay = percentile(samples.map((sample) => sample.value), 95);
        if (p95Delay > worstDelayMs) {
            worstDelayMs = p95Delay;
            worstQueue = queueName;
        }
    }

    if (qualifyingSamples === 0) return;
    updateSloState('queueDelay', worstDelayMs);

    const target = sloState.queueDelay;
    const breachThreshold = thresholds.queueDelayMs;
    const recoveryThreshold = breachThreshold * RECOVERY_HYSTERESIS_RATIO;
    const isBreached = target.breached
        ? worstDelayMs > recoveryThreshold
        : worstDelayMs > breachThreshold;

    if (!target.breached && isBreached) {
        target.breached = true;
        target.lastBreachAt = new Date().toISOString();
        await emitSloBreach('SLO_QUEUE_DELAY_BREACH', 'Queue delay exceeded SLO threshold', {
            queueName: worstQueue || 'unknown',
            p95DelayMs: worstDelayMs,
            thresholdMs: breachThreshold,
            recoveryThresholdMs: recoveryThreshold,
            evaluatedQueues: qualifyingSamples,
            windowMs: thresholds.evaluationWindowMs,
        });
        return;
    }

    if (target.breached && !isBreached) {
        target.breached = false;
        target.lastRecoveryAt = new Date().toISOString();
        await emitSloRecovery('SLO_QUEUE_DELAY_RECOVERED', 'Queue delay recovered within SLO', {
            queueName: worstQueue || 'unknown',
            p95DelayMs: worstDelayMs,
            thresholdMs: breachThreshold,
            evaluatedQueues: qualifyingSamples,
            windowMs: thresholds.evaluationWindowMs,
        });
    }
};
