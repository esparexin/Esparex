import { env } from '../config/env';
import logger from '../utils/logger';
import { adWorker } from './adWorker';
import { notificationDeliveryWorker } from './notificationDeliveryWorker';
import { notificationMatchWorker } from './notificationMatchWorker';
import { startPaymentWorker } from './paymentWorker';
import { imageOptimizationWorker } from './imageWorker';
import { closeDB } from '../config/db';
import { gracefulShutdown } from '../utils/shutdownHandler';
import { workerStatusGauge } from '../utils/metrics';
import { getLocalWorkerStatuses, publishWorkerHeartbeat, setLocalWorkerStatus } from '../utils/workerStatus';
import { redisConnection, shouldDisableQueueConnection } from '../queues/redisConnection';
import { registerWorkerDiagnostics } from './workerDiagnostics';

let started = false;

export const startWorkers = () => {
    if (started || env.PROCESS_ROLE !== 'worker' || shouldDisableQueueConnection) return;
    const paymentWorker = startPaymentWorker();
    started = true;
    logger.info('Starting background workers...');

    const workers: Array<{ name: string; queueName: string; worker: import('bullmq').Worker }> = [
        { name: 'AdWorker', queueName: 'ad-events', worker: adWorker as Partial<import('bullmq').Worker> as import('bullmq').Worker },
        { name: 'NotificationDeliveryWorker', queueName: 'notification.delivery.queue', worker: notificationDeliveryWorker as Partial<import('bullmq').Worker> as import('bullmq').Worker },
        { name: 'NotificationMatchWorker', queueName: 'notification.match.queue', worker: notificationMatchWorker as Partial<import('bullmq').Worker> as import('bullmq').Worker },
        ...(paymentWorker ? [{ name: 'PaymentWorker', queueName: 'payment-events', worker: paymentWorker as Partial<import('bullmq').Worker> as import('bullmq').Worker }] : []),
        { name: 'ImageOptimizationWorker', queueName: 'image-optimization-events', worker: imageOptimizationWorker as Partial<import('bullmq').Worker> as import('bullmq').Worker },
    ];

    let shuttingDown = false;
    for (const { name, queueName, worker } of workers) {
        registerWorkerDiagnostics(name, queueName, worker, () => shuttingDown);
    }

    adWorker.on('ready', () => {
        logger.info("AdWorker is fully running and listening to 'ad-events' queue.");
    });

    notificationDeliveryWorker.on('ready', () => {
        logger.info("NotificationDeliveryWorker is fully running and listening to 'notification.delivery.queue' queue.");
    });

    paymentWorker?.on('ready', () => {
        logger.info("PaymentWorker is fully running and listening to 'payment-events' queue.");
    });
    notificationMatchWorker.on('ready', () => {
        logger.info("NotificationMatchWorker is fully running and listening to 'notification.match.queue'.");
    });

    imageOptimizationWorker.on('ready', () => {
        logger.info("ImageOptimizationWorker is fully running and listening to 'image-optimization-events'.");
    });

    if (!shouldDisableQueueConnection && typeof (redisConnection as { on?: (event: string, listener: (...args: unknown[]) => void) => void }).on === 'function') {
        redisConnection.on('ready', () => {
            if (shuttingDown) return;
            for (const entry of workers) {
                void (async () => {
                    try {
                        await Promise.resolve(entry.worker.resume());
                        setLocalWorkerStatus(entry.name, 'up', {
                            queueName: entry.queueName,
                            reason: 'redis_recovered',
                        });
                        workerStatusGauge.labels(entry.name).set(1);
                        await publishWorkerHeartbeat(entry.name, 'up', {
                            queueName: entry.queueName,
                            reason: 'redis_recovered',
                        });
                    } catch (error: unknown) {
                        logger.warn(`[${entry.name}] Failed to resume after Redis ready`, {
                            queueName: entry.queueName,
                            error: error instanceof Error ? error.message : String(error),
                        });
                    }
                })();
            }
        });
    }

    const workerHeartbeatInterval = setInterval(() => {
        const heartbeats = getLocalWorkerStatuses().map((entry) =>
            publishWorkerHeartbeat(entry.name, entry.status, entry.details)
        );
        void Promise.allSettled(heartbeats);
    }, 15_000);
    workerHeartbeatInterval.unref();

    const handleShutdown = async () => {
        if (shuttingDown) return;
        shuttingDown = true;
        clearInterval(workerHeartbeatInterval);
        await gracefulShutdown({
            workers: workers.map((entry) => entry.worker),
            closeDatabases: closeDB
        });
    };

    process.on('SIGTERM', () => void handleShutdown());
    process.on('SIGINT', () => void handleShutdown());
};
