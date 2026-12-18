import { createWorkerRecovery } from './workerRecovery';
import logger from '../utils/logger';
import { captureException } from '../config/sentry';
import { queueJobDuration, queueJobFailuresTotal, queueJobsProcessedTotal, workerStatusGauge } from '../utils/metrics';
import { publishWorkerHeartbeat, setLocalWorkerStatus } from '../utils/workerStatus';
import { registerQueueFailureWindow } from './queueFailures';

const activeJobStartTimes = new Map<string, number>();

const isRedisConnectivityIssue = (error: Error): boolean => {
    const candidate = `${error.name}:${error.message}`.toLowerCase();
    return candidate.includes('redis') ||
        candidate.includes('econnrefused') ||
        candidate.includes('econnreset') ||
        candidate.includes('etimedout');
};

const toJobMetricLabel = (jobName: string | undefined | null): string => {
    const candidate = typeof jobName === 'string' && jobName.trim().length > 0 ? jobName : 'unknown';
    return candidate.slice(0, 120);
};

export const registerWorkerDiagnostics = (
    workerName: string,
    queueName: string,
    worker: import('bullmq').Worker,
    isShuttingDown: () => boolean
) => {
    const { resetRecoveryCounters, scheduleWorkerAutoRecovery } =
        createWorkerRecovery(workerName, queueName, worker);

    setLocalWorkerStatus(workerName, 'starting', { queueName });
    workerStatusGauge.labels(workerName).set(0);
    void publishWorkerHeartbeat(workerName, 'starting', { queueName });

    worker.on('ready', () => {
        resetRecoveryCounters();
        setLocalWorkerStatus(workerName, 'up', { queueName });
        workerStatusGauge.labels(workerName).set(1);
        void publishWorkerHeartbeat(workerName, 'up', { queueName });
    });

    worker.on('active', (job) => {
        if (!job) return;
        activeJobStartTimes.set(`${queueName}:${String(job.id)}`, Date.now());
    });

    worker.on('completed', (job) => {
        const jobLabel = toJobMetricLabel(job?.name);
        if (job) {
            const key = `${queueName}:${String(job.id)}`;
            const startedAt = activeJobStartTimes.get(key);
            if (startedAt) {
                queueJobDuration.labels(queueName, jobLabel, 'completed').observe((Date.now() - startedAt) / 1000);
                activeJobStartTimes.delete(key);
            }
        }
        queueJobsProcessedTotal.labels(queueName, jobLabel, 'completed').inc();
        resetRecoveryCounters();
        setLocalWorkerStatus(workerName, 'up', { queueName });
        workerStatusGauge.labels(workerName).set(1);
        void publishWorkerHeartbeat(workerName, 'up', { queueName });
    });

    worker.on('stalled', (jobId) => {
        logger.warn(`[${workerName}] Job stalled`, { queueName, jobId });
        queueJobFailuresTotal.labels(queueName, 'unknown', 'stalled').inc();
        setLocalWorkerStatus(workerName, 'degraded', { queueName, reason: 'stalled' });
        workerStatusGauge.labels(workerName).set(0);
        void publishWorkerHeartbeat(workerName, 'degraded', { queueName, reason: 'stalled', jobId });
    });

    worker.on('closed', () => {
        setLocalWorkerStatus(workerName, 'down', { queueName, reason: 'closed' });
        workerStatusGauge.labels(workerName).set(0);
        void publishWorkerHeartbeat(workerName, 'down', { queueName, reason: 'closed' });
        if (isShuttingDown()) return;
        logger.error(`[${workerName}] Worker closed unexpectedly`, { queueName });
        void scheduleWorkerAutoRecovery('runtime_error', 'worker_closed');
    });

    worker.on('failed', (job, error) => {
        const jobLabel = toJobMetricLabel(job?.name);
        if (job) {
            const key = `${queueName}:${String(job.id)}`;
            const startedAt = activeJobStartTimes.get(key);
            if (startedAt) {
                queueJobDuration.labels(queueName, jobLabel, 'failed').observe((Date.now() - startedAt) / 1000);
                activeJobStartTimes.delete(key);
            }
        }
        queueJobsProcessedTotal.labels(queueName, jobLabel, 'failed').inc();
        queueJobFailuresTotal.labels(queueName, jobLabel, 'failed').inc();

        const err = error instanceof Error ? error : new Error(String(error));
        captureException(err, {
            workerName,
            queueName,
            jobId: job?.id ? String(job.id) : 'unknown',
            jobName: jobLabel,
            attemptsMade: job?.attemptsMade,
        });
        void registerQueueFailureWindow(queueName, workerName);

        setLocalWorkerStatus(workerName, 'degraded', {
            queueName,
            reason: 'job_failed',
            jobName: jobLabel,
            jobId: job?.id ? String(job.id) : undefined,
        });
        workerStatusGauge.labels(workerName).set(0);
        void publishWorkerHeartbeat(workerName, 'degraded', {
            queueName,
            reason: 'job_failed',
            jobName: jobLabel,
            jobId: job?.id ? String(job.id) : undefined,
        });
    });

    worker.on('error', (error) => {
        logger.error(`[${workerName}] Worker error`, { queueName, error: error.message });
        queueJobFailuresTotal.labels(queueName, 'unknown', 'runtime_error').inc();
        captureException(error, {
            workerName,
            queueName,
            phase: 'runtime_error',
        });
        void registerQueueFailureWindow(queueName, workerName);
        setLocalWorkerStatus(workerName, 'down', { queueName, reason: 'runtime_error', error: error.message });
        workerStatusGauge.labels(workerName).set(0);
        void publishWorkerHeartbeat(workerName, 'down', {
            queueName,
            reason: 'runtime_error',
            error: error.message,
        });

        if (isRedisConnectivityIssue(error)) {
            logger.warn(`[${workerName}] Pausing worker due to Redis connectivity issue`, { queueName });
            void worker.pause(true).catch((pauseError) => {
                logger.error(`[${workerName}] Failed to pause worker`, {
                    queueName,
                    error: pauseError instanceof Error ? pauseError.message : String(pauseError),
                });
            });
            void scheduleWorkerAutoRecovery('redis_recovered', error.message);
            return;
        }
        void scheduleWorkerAutoRecovery('runtime_error', error.message);
    });
};
