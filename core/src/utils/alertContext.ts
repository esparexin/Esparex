import { env } from '../config/env';
import { TraceContext } from '@esparex/shared';
import { getReliabilityContextSnapshot } from './reliabilityContext';

export type ReliabilitySeverity = 'critical' | 'high' | 'warning' | 'info';

export interface ReliabilityAlertEvent {
    type: string;
    title: string;
    severity: ReliabilitySeverity;
    summary: string;
    service?: string;
    module?: string;
    metadata?: Record<string, unknown>;
    timestamp?: string;
    dedupeKey?: string;
}

export type ChannelDelivery = {
    channel: 'slack' | 'email';
    success: boolean;
    skipped?: boolean;
    error?: string;
};

export const normalizeString = (value: unknown): string | undefined => {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
};

const inferQueueJobId = (type: string, metadata: Record<string, unknown>): string | undefined => {
    const candidate = normalizeString(metadata.jobId) || normalizeString(metadata.sourceJobId);
    if (candidate) return candidate;
    const queueMarker = normalizeString(metadata.queueName) || normalizeString(metadata.sourceQueue);
    if (!queueMarker && !type.toLowerCase().includes('queue') && !type.toLowerCase().includes('dlq')) {
        return undefined;
    }
    return 'aggregate';
};

const inferRequestPath = (type: string, metadata: Record<string, unknown>): string => {
    const directPath = normalizeString(metadata.requestPath) || normalizeString(metadata.path) || normalizeString(metadata.url);
    if (directPath) return directPath;

    const queueName = normalizeString(metadata.queueName) || normalizeString(metadata.sourceQueue);
    if (queueName) {
        const jobName = normalizeString(metadata.jobName) || normalizeString(metadata.sourceJobName) || 'unknown-job';
        return `queue://${queueName}/${jobName}`;
    }

    if (type.toLowerCase().includes('queue') || type.toLowerCase().includes('dlq')) {
        return 'queue://unknown/unknown-job';
    }
    return 'n/a';
};

export const resolveAlertGrouping = (event: ReliabilityAlertEvent): {
    service: string;
    module: string;
    groupKey: string;
} => {
    const metadata = event.metadata || {};
    const service = normalizeString(event.service) ||
        normalizeString(metadata.service) ||
        (env.PROCESS_ROLE === 'worker' ? 'worker-runtime' : 'api-runtime');
    const moduleName = normalizeString(event.module) || normalizeString(metadata.module) || 'reliability';
    return {
        service,
        module: moduleName,
        groupKey: `${service}:${moduleName}:${event.type}`
    };
};

export const enrichAlertEvent = (
    event: ReliabilityAlertEvent,
    grouping: { service: string; module: string }
): ReliabilityAlertEvent => {
    const context = getReliabilityContextSnapshot();
    const metadata = { ...(event.metadata || {}) };
    const traceId = normalizeString(metadata.traceId) ||
        normalizeString(context.traceId) ||
        normalizeString(TraceContext.getCorrelationId()) ||
        'no-context';
    const userId = normalizeString(metadata.userId) || normalizeString(context.userId);
    const requestPath = inferRequestPath(event.type, {
        ...metadata,
        requestPath: metadata.requestPath ?? context.requestPath,
        path: metadata.path ?? context.requestPath,
        queueName: metadata.queueName ?? context.queueName,
        jobName: metadata.jobName ?? context.jobName,
    });
    const jobId = inferQueueJobId(event.type, {
        ...metadata,
        jobId: metadata.jobId ?? context.jobId,
        sourceJobId: metadata.sourceJobId ?? context.jobId,
        queueName: metadata.queueName ?? context.queueName,
        sourceQueue: metadata.sourceQueue ?? context.queueName,
    });

    const enrichedMetadata: Record<string, unknown> = {
        ...metadata,
        service: grouping.service,
        module: grouping.module,
        traceId,
        requestPath,
    };
    if (userId) enrichedMetadata.userId = userId;
    if (jobId) enrichedMetadata.jobId = jobId;

    return {
        ...event,
        service: grouping.service,
        module: grouping.module,
        metadata: enrichedMetadata,
        timestamp: event.timestamp || new Date().toISOString(),
    };
};
