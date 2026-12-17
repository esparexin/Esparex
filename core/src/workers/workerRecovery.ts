import logger from '../utils/logger';
import { env } from '../config/env';
import { reliabilityAlertsTotal, workerStatusGauge } from '../utils/metrics';
import { emitReliabilityAlert } from '../utils/reliabilityAlerts';
import { publishWorkerHeartbeat, setLocalWorkerStatus } from '../utils/workerStatus';

const WORKER_AUTO_RECOVERY_DELAY_MS = env.RELIABILITY_WORKER_AUTO_RECOVERY_DELAY_MS ?? 5_000;

const WORKER_AUTO_RECOVERY_MAX_ATTEMPTS = env.RELIABILITY_WORKER_AUTO_RECOVERY_MAX_ATTEMPTS ?? 3;

const workerRecoveryAttempts = new Map<string, number>();

const workerRecoveryPending = new Set<string>();

export const createWorkerRecovery = (
    workerName: string,
    queueName: string,
    worker: import('bullmq').Worker
) => {
    const recoveryKey = `${workerName}:${queueName}`;
    const resetRecoveryCounters = () => {
        workerRecoveryAttempts.set(recoveryKey, 0);
        workerRecoveryPending.delete(recoveryKey);
    };

    const scheduleWorkerAutoRecovery = async (
        reason: 'runtime_error' | 'redis_recovered',
        errorMessage?: string
    ): Promise<void> => {
        if (workerRecoveryPending.has(recoveryKey)) {
            return;
        }

        const attempts = workerRecoveryAttempts.get(recoveryKey) || 0;
        if (attempts >= WORKER_AUTO_RECOVERY_MAX_ATTEMPTS) {
            reliabilityAlertsTotal.labels('WORKER_AUTO_RECOVERY_EXHAUSTED', 'critical').inc();
            await emitReliabilityAlert({
                type: 'WORKER_AUTO_RECOVERY_EXHAUSTED',
                title: 'Worker auto-recovery exhausted',
                severity: 'critical',
                summary: `Worker ${workerName} exceeded auto-recovery attempts`,
                dedupeKey: `worker_recovery_exhausted:${workerName}:${queueName}`,
                service: 'worker-runtime',
                module: 'worker-recovery',
                metadata: {
                    workerName,
                    queueName,
                    attempts,
                    maxAttempts: WORKER_AUTO_RECOVERY_MAX_ATTEMPTS,
                    reason,
                    error: errorMessage,
                },
            });
            if (env.PROCESS_ROLE === 'worker') {
                logger.error(`[${workerName}] Triggering process restart after recovery exhaustion`, { queueName, attempts });
                setTimeout(() => process.exit(1), 2_000).unref();
            }
            return;
        }

        workerRecoveryPending.add(recoveryKey);
        workerRecoveryAttempts.set(recoveryKey, attempts + 1);
        setLocalWorkerStatus(workerName, 'degraded', {
            queueName,
            reason: 'auto_recovery_scheduled',
            attempts: attempts + 1,
            trigger: reason,
        });
        workerStatusGauge.labels(workerName).set(0);
        void publishWorkerHeartbeat(workerName, 'degraded', {
            queueName,
            reason: 'auto_recovery_scheduled',
            attempts: attempts + 1,
            trigger: reason,
        });

        setTimeout(() => {
            void (async () => {
                try {
                    logger.warn(`[${workerName}] Starting worker auto-recovery attempt`, {
                        queueName,
                        attempt: attempts + 1,
                        reason,
                    });
                    await worker.pause(true);
                    await worker.resume();
                    resetRecoveryCounters();
                    setLocalWorkerStatus(workerName, 'up', {
                        queueName,
                        reason: 'auto_recovered',
                        attempts: attempts + 1,
                    });
                    workerStatusGauge.labels(workerName).set(1);
                    await publishWorkerHeartbeat(workerName, 'up', {
                        queueName,
                        reason: 'auto_recovered',
                        attempts: attempts + 1,
                    });
                    reliabilityAlertsTotal.labels('WORKER_AUTO_RECOVERED', 'info').inc();
                    await emitReliabilityAlert({
                        type: 'WORKER_AUTO_RECOVERED',
                        title: 'Worker auto-recovered',
                        severity: 'info',
                        summary: `Worker ${workerName} resumed successfully`,
                        dedupeKey: `worker_auto_recovered:${workerName}:${queueName}`,
                        service: 'worker-runtime',
                        module: 'worker-recovery',
                        metadata: {
                            workerName,
                            queueName,
                            attempt: attempts + 1,
                            trigger: reason,
                        },
                    });
                } catch (recoveryError) {
                    workerRecoveryPending.delete(recoveryKey);
                    logger.error(`[${workerName}] Worker auto-recovery failed`, {
                        queueName,
                        attempt: attempts + 1,
                        error: recoveryError instanceof Error ? recoveryError.message : String(recoveryError),
                    });
                    void scheduleWorkerAutoRecovery(
                        reason,
                        recoveryError instanceof Error ? recoveryError.message : String(recoveryError)
                    );
                }
            })();
        }, WORKER_AUTO_RECOVERY_DELAY_MS).unref();
    };

    return { resetRecoveryCounters, scheduleWorkerAutoRecovery };
};
