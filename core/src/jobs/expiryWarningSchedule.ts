import { addJobWithTrace, type TraceableJobData } from '../utils/queueWrapper';
import { Queue } from 'bullmq';
import { redisConnection, shouldDisableQueueConnection } from '../queues/redisConnection';
import { createNoopQueue } from '../queues/queueDefaults';

const expiryWarningQueue = shouldDisableQueueConnection
    ? createNoopQueue<TraceableJobData>()
    : new Queue('expiry_warning_queue', { connection: redisConnection });

/**
 * 🛠️ Register the job to the queue
 */
export const scheduleExpiryWarningJob = async (correlationId: string): Promise<void> => {
    await addJobWithTrace(
        expiryWarningQueue,
        'proactive_expiry_warning',
        {},
        {
            repeat: { pattern: '0 8 * * *' }, // Run daily at 8:00 AM
            removeOnComplete: true,
            removeOnFail: 1000,
        },
        correlationId
    );
};
