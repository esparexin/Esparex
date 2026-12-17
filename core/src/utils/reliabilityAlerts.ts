import { env } from '../config/env';
import { captureException } from '../config/sentry';
import logger from './logger';
import { type ReliabilityAlertEvent, resolveAlertGrouping, normalizeString, enrichAlertEvent, type ChannelDelivery } from './alertContext';
import { sendSlackAlert, sendEmailAlert } from './alertDelivery';

export { type ReliabilitySeverity, type ReliabilityAlertEvent } from './alertContext';
const ALERT_THROTTLE_MS = env.RELIABILITY_ALERT_THROTTLE_MS ?? 5 * 60 * 1000;

const ALERT_STATE_RETENTION_MS = Math.max(ALERT_THROTTLE_MS * 12, 30 * 60 * 1000);

const ALERT_STATE_MAX_KEYS = 5_000;

type AlertState = {
    lastSentAt: number;
    suppressedCount: number;
    lastSeenAt: number;
};

const alertStateByKey = new Map<string, AlertState>();

const pruneAlertState = (now: number): void => {
    if (alertStateByKey.size <= ALERT_STATE_MAX_KEYS) return;
    const cutoff = now - ALERT_STATE_RETENTION_MS;
    for (const [key, state] of alertStateByKey.entries()) {
        if (state.lastSeenAt < cutoff) {
            alertStateByKey.delete(key);
        }
    }
    if (alertStateByKey.size <= ALERT_STATE_MAX_KEYS) return;
    const overflow = alertStateByKey.size - ALERT_STATE_MAX_KEYS;
    if (overflow <= 0) return;
    const keys = Array.from(alertStateByKey.keys()).slice(0, overflow);
    for (const key of keys) {
        alertStateByKey.delete(key);
    }
};

const shouldThrottleAlert = (key: string): { throttled: boolean; suppressed: number } => {
    const now = Date.now();
    const state = alertStateByKey.get(key);
    if (state && now - state.lastSentAt < ALERT_THROTTLE_MS) {
        state.suppressedCount += 1;
        state.lastSeenAt = now;
        alertStateByKey.set(key, state);
        return { throttled: true, suppressed: state.suppressedCount };
    }
    const suppressed = state?.suppressedCount ?? 0;
    alertStateByKey.set(key, {
        lastSentAt: now,
        suppressedCount: 0,
        lastSeenAt: now,
    });
    pruneAlertState(now);
    return { throttled: false, suppressed };
};

const getDisabledSubsystem = (event: ReliabilityAlertEvent): string | null => {
    const type = event.type.toLowerCase();
    const service = (event.service || '').toLowerCase();
    const moduleStr = (event.module || '').toLowerCase();
    const allText = `${type} ${service} ${moduleStr}`;

    if ((allText.includes('redis') || allText.includes('cache')) && !env.ALLOW_REDIS) {
        return 'Redis';
    }
    if ((allText.includes('queue') || allText.includes('worker') || allText.includes('job'))) {
        if (!env.ALLOW_REDIS) return 'Queue (requires Redis)';
        if (!env.ALLOW_SCHEDULER_QUEUE && !env.RUN_SCHEDULERS) return 'Queue/Worker';
    }
    return null;
};

export const emitReliabilityAlert = async (event: ReliabilityAlertEvent): Promise<void> => {
    if (!env.RELIABILITY_ALERTS_ENABLED) return;

    const disabledSubsystem = getDisabledSubsystem(event);
    if (disabledSubsystem) {
        const dedupeKey = `disabled_log_${disabledSubsystem}`;
        if (!alertStateByKey.has(dedupeKey)) {
            logger.info(`[RELIABILITY_ALERT] ${disabledSubsystem} intentionally disabled for this runtime. Suppressing alert: ${event.title}`);
            alertStateByKey.set(dedupeKey, { lastSentAt: Date.now(), suppressedCount: 1, lastSeenAt: Date.now() });
        }
        return;
    }

    const grouping = resolveAlertGrouping(event);
    const dedupeFingerprint = normalizeString(event.dedupeKey) || `${event.type}:${event.severity}`;
    const throttleKey = `${grouping.groupKey}:${dedupeFingerprint}`;
    const throttleResult = shouldThrottleAlert(throttleKey);
    if (throttleResult.throttled) {
        logger.warn('[RELIABILITY_ALERT] throttled duplicate alert', {
            dedupeKey: throttleKey,
            type: event.type
        });
        return;
    }

    const enrichedEvent = enrichAlertEvent(event, grouping);
    if (throttleResult.suppressed > 0) {
        enrichedEvent.metadata = {
            ...(enrichedEvent.metadata || {}),
            suppressedDuringCooldown: throttleResult.suppressed,
            cooldownMs: ALERT_THROTTLE_MS,
        };
    }

    const slackDelivery = await sendSlackAlert(enrichedEvent);
    let emailDelivery: ChannelDelivery | null = null;

    if (!slackDelivery.success) {
        emailDelivery = await sendEmailAlert(enrichedEvent);
    }

    logger.warn('[RELIABILITY_ALERT] emitted', {
        type: enrichedEvent.type,
        severity: enrichedEvent.severity,
        service: enrichedEvent.service,
        module: enrichedEvent.module,
        slack: slackDelivery,
        email: emailDelivery,
        metadata: enrichedEvent.metadata,
    });

    if (!slackDelivery.success && !emailDelivery?.success) {
        captureException(new Error('Reliability alert delivery failed on all channels'), {
            eventType: enrichedEvent.type,
            severity: enrichedEvent.severity,
            slackError: slackDelivery.error,
            emailError: emailDelivery?.error,
            metadata: enrichedEvent.metadata,
        });
    }
};
