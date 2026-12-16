import { env } from '../config/env';
import { emitReliabilityAlert } from '../utils/reliabilityAlerts';

const QUEUE_FAILURE_WINDOW_MS = env.RELIABILITY_QUEUE_FAILURE_WINDOW_MS ?? 60_000;

const QUEUE_FAILURE_SPIKE_THRESHOLD = env.RELIABILITY_QUEUE_FAILURE_SPIKE_THRESHOLD ?? 20;

const queueFailureWindow = new Map<string, number[]>();

export const registerQueueFailureWindow = async (
    queueName: string,
    workerName: string
): Promise<void> => {
    const now = Date.now();
    const series = queueFailureWindow.get(queueName) || [];
    const nextSeries = series.filter((timestamp) => now - timestamp <= QUEUE_FAILURE_WINDOW_MS);
    nextSeries.push(now);
    queueFailureWindow.set(queueName, nextSeries);

    if (nextSeries.length >= QUEUE_FAILURE_SPIKE_THRESHOLD) {
        await emitReliabilityAlert({
            type: 'QUEUE_FAILURE_SPIKE',
            title: 'Queue failure spike detected',
            severity: 'critical',
            summary: `Queue ${queueName} crossed failure threshold`,
            dedupeKey: `queue_failure_spike:${queueName}`,
            metadata: {
                queueName,
                workerName,
                failuresInWindow: nextSeries.length,
                windowMs: QUEUE_FAILURE_WINDOW_MS,
                threshold: QUEUE_FAILURE_SPIKE_THRESHOLD,
            },
        });
    }
};
