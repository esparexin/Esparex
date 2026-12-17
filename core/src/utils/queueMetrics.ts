import client from 'prom-client';

/**
 * Queue Job Processing Duration
 * Tracks worker processing time by queue/job/status.
 */
export const queueJobDuration = new client.Histogram({
    name: 'esparex_queue_job_duration_seconds',
    help: 'Duration of queue job processing in seconds',
    labelNames: ['queue', 'job', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.5, 1, 3, 5, 10, 30, 60],
});

/**
 * Queue Job Failures Counter
 * Tracks worker and queue failure events.
 */
export const queueJobFailuresTotal = new client.Counter({
    name: 'esparex_queue_job_failures_total',
    help: 'Total failed queue jobs',
    labelNames: ['queue', 'job', 'reason'],
});

/**
 * Queue Job Processed Counter
 */
export const queueJobsProcessedTotal = new client.Counter({
    name: 'esparex_queue_jobs_processed_total',
    help: 'Total processed queue jobs',
    labelNames: ['queue', 'job', 'status'],
});

export const queueStatusGauge = new client.Gauge({
    name: 'esparex_queue_status',
    help: 'Queue status (1=up, 0.5=degraded, 0=down)',
    labelNames: ['queue'],
});

export const workerStatusGauge = new client.Gauge({
    name: 'esparex_worker_status',
    help: 'Worker status (1=up, 0=down)',
    labelNames: ['worker'],
});
