import { pLimit } from '../../../utils/pLimit';
import { notificationDeliveryQueue } from '../../../queues/adQueue';
import { NotificationIntent } from '../domain/NotificationIntent';
import logger from '../../../utils/logger';
import { releaseQueueIdempotencySlot, reserveQueueIdempotencySlot } from '../../../queues/queueIdempotency';
import { withQueueDefaults } from '../../../queues/queueDefaults';
import { addJobWithTrace, type TraceableJobData } from '../../../utils/queueWrapper';
import { isQueueConnectionAvailable } from '../../../queues/redisConnection';
import { emitReliabilityAlert } from '../../../utils/reliabilityAlerts';
import { reliabilityAlertsTotal } from '../../../utils/metrics';
import { captureException } from '../../../config/sentry';
import { executeDispatch } from './NotificationDelivery';
import { type DispatchOptions, type NotificationDispatchResult } from './notificationDispatcherTypes';

export { type NotificationDispatchResult } from './notificationDispatcherTypes';
export interface NotificationBulkDispatchResult {
    successCount: number;
    skippedCount: number;
    failureCount: number;
}

export class NotificationDispatcher {
    /**
     * Entry point for all notifications.
     * Pushes the intent to a background queue for processing.
     */
    static async dispatch(

        intent: NotificationIntent,
        options: DispatchOptions = {}
    ): Promise<NotificationDispatchResult> {
        try {
            const jobData: TraceableJobData & {
                intent: ConstructorParameters<typeof NotificationIntent>[0];
                options: DispatchOptions;
            } = {
                intent: { ...intent },
                options
            };

            const reserved = await reserveQueueIdempotencySlot(
                'notification.delivery.queue',
                intent.dedupKey,
                24 * 60 * 60
            );
            if (!reserved) {
                logger.debug('[Dispatcher] Duplicate notification enqueue skipped by idempotency slot', {
                    dedupKey: intent.dedupKey,
                    userId: intent.userId
                });
                return { success: true, skipped: true };
            }

            if (!isQueueConnectionAvailable()) {
                reliabilityAlertsTotal.labels('QUEUE_PAUSED_REDIS_UNAVAILABLE', 'high').inc();
                void emitReliabilityAlert({
                    type: 'QUEUE_PAUSED_REDIS_UNAVAILABLE',
                    title: 'Queue paused due to Redis outage',
                    severity: 'high',
                    summary: 'notification.delivery.queue is unavailable; using sync fallback',
                    dedupeKey: 'queue_paused_notification_delivery',
                    metadata: {
                        queueName: 'notification.delivery.queue',
                        userId: intent.userId,
                        dedupKey: intent.dedupKey,
                    },
                });
                return this.executeDispatch(intent, options);
            }

            await addJobWithTrace(
                notificationDeliveryQueue,
                intent.type === 'SYSTEM' ? 'system_notification' : 'user_notification',
                jobData,
                withQueueDefaults({
                    jobId: intent.dedupKey,
                    priority: intent.priority === 'high' ? 1 : (intent.priority === 'medium' ? 2 : 3),
                    removeOnComplete: 500,
                    removeOnFail: 1_000,
                }),
                intent.userId
            );

            return { success: true };
        } catch (error) {
            await releaseQueueIdempotencySlot(
                'notification.delivery.queue',
                intent.dedupKey
            );
            logger.error('[Dispatcher] Failed to enqueue notification', {
                userId: intent.userId,
                type: intent.type,
                error: error instanceof Error ? error.message : String(error)
            });
            captureException(error instanceof Error ? error : new Error(String(error)), {
                phase: 'notification_enqueue',
                userId: intent.userId,
                type: intent.type,
                dedupKey: intent.dedupKey,
            });

            // Fallback to sync dispatch in case of queue failure for resiliency
            return this.executeDispatch(intent, options);
        }
    }

    /**
     * Execution engine: Persists to DB, updates real-time version, and pushes to FCM.
     * Called by the background worker.
     */
    static async executeDispatch(intent: NotificationIntent, options: DispatchOptions = {}): Promise<NotificationDispatchResult> {
        return executeDispatch(intent, options);
    }

    /**
     * Batch API for worker optimisation.
     * Dispatches intents with bounded concurrency to avoid overwhelming Redis/BullMQ.
     */
    static async bulkDispatch(
        intents: NotificationIntent[],
        options: DispatchOptions = {}
    ): Promise<NotificationBulkDispatchResult> {
        const limit = pLimit(5);
        let successCount = 0;
        let skippedCount = 0;
        let failureCount = 0;

        await Promise.all(intents.map(intent =>
            limit(async () => {
                try {
                    const result = await this.dispatch(intent, options);
                    if (result.skipped) {
                        skippedCount += 1;
                        return;
                    }
                    successCount += 1;
                } catch (err: unknown) {
                    failureCount += 1;
                    logger.warn(`[Dispatcher:Bulk] Single intent failed inside batch`, { dedupKey: intent.dedupKey, error: (err as Error).message });
                }
            })
        ));
        return { successCount, skippedCount, failureCount };
    }
}
