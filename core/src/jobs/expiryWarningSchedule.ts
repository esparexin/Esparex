import { withJobTrace, type TraceableJobData } from '../utils/queueWrapper';
import { Queue } from 'bullmq';
import { redisConnection, shouldDisableQueueConnection } from '../queues/redisConnection';

const expiryWarningQueue = shouldDisableQueueConnection
    ? undefined
    : new Queue<TraceableJobData>('expiry_warning_queue', { connection: redisConnection });

export const scheduleExpiryWarningJob = async (correlationId: string): Promise<void> => {
    if (!expiryWarningQueue) return;
    const name = 'proactive_expiry_warning';
    const pattern = '0 8 * * *';
    // BullMQ 5 assigned a generated key. Retain it during upgrades to avoid scheduling twice.
    const schedules = await expiryWarningQueue.getJobSchedulers(0, 1);
    const [current] = schedules;
    if (schedules.length > 1 || (current && (current.name !== name || current.pattern !== pattern))) {
        throw new Error('Unexpected expiry warning schedule');
    }
    await expiryWarningQueue.upsertJobScheduler(current?.key ?? name, { pattern }, {
        name,
        data: withJobTrace({}, correlationId),
        opts: { removeOnComplete: true, removeOnFail: 1000 },
    });
};
