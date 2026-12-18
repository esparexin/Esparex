import { env } from '../config/env';
import { renderReliabilityAlertEmail } from '../domains/notifications/templates/EmailLayout';
import { type ReliabilityAlertEvent, type ChannelDelivery } from './alertContext';

const safeJsonStringify = (value: unknown): string => {
    try {
        return JSON.stringify(value, null, 2);
    } catch {
        return JSON.stringify({ note: 'metadata serialization failed' }, null, 2);
    }
};

const parseRecipients = (): string[] => {
    return (env.RELIABILITY_ALERT_EMAIL_TO || '')
        .split(',')
        .map((value) => value.trim())
        .filter((value) => value.length > 0);
};

const toSlackText = (event: ReliabilityAlertEvent): string => {
    const payload = event.metadata || {};
    return [
        `*${event.title}*`,
        `Severity: ${event.severity.toUpperCase()}`,
        `Type: ${event.type}`,
        `Service: ${event.service || 'unknown'}`,
        `Module: ${event.module || 'unknown'}`,
        `Summary: ${event.summary}`,
        `Timestamp: ${event.timestamp || new Date().toISOString()}`,
        'Metadata:',
        '```',
        safeJsonStringify(payload),
        '```',
    ].join('\n');
};

export const sendSlackAlert = async (event: ReliabilityAlertEvent): Promise<ChannelDelivery> => {
    const webhookUrl = env.RELIABILITY_SLACK_WEBHOOK_URL?.trim();
    if (!webhookUrl) {
        return { channel: 'slack', success: false, skipped: true, error: 'slack webhook not configured' };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5_000);

    try {
        const response = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
                text: toSlackText(event),
            }),
            signal: controller.signal,
        });
        if (!response.ok) {
            throw new Error(`Slack webhook rejected (${response.status})`);
        }
        return { channel: 'slack', success: true };
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        return { channel: 'slack', success: false, error: reason };
    } finally {
        clearTimeout(timer);
    }
};

export const sendEmailAlert = async (event: ReliabilityAlertEvent): Promise<ChannelDelivery> => {
    const recipients = parseRecipients();
    if (recipients.length === 0) {
        return { channel: 'email', success: false, skipped: true, error: 'alert email recipients not configured' };
    }

    const subject = `[${event.severity.toUpperCase()}] ${event.title}`;
    const metadataJson = safeJsonStringify(event.metadata || {})
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const html = renderReliabilityAlertEmail({
        title: event.title,
        severity: event.severity,
        type: event.type,
        service: event.service || 'unknown',
        module: event.module || 'unknown',
        summary: event.summary,
        timestamp: event.timestamp || new Date().toISOString(),
        metadataJson,
    });

    let delivered = 0;
    const failures: string[] = [];

    // Lazy load EmailService to resolve startup circular dependency
    const servicePath = '../domains/notifications/application/EmailService';
    const { emailService } = require(servicePath) as typeof import('../domains/notifications/application/EmailService');

    for (const recipient of recipients) {
        const ok = await emailService.sendEmail(recipient, subject, html);
        if (ok) {
            delivered += 1;
        } else {
            failures.push(recipient);
        }
    }

    if (delivered > 0) {
        return { channel: 'email', success: true };
    }

    return {
        channel: 'email',
        success: false,
        error: failures.length > 0 ? `email delivery failed for: ${failures.join(', ')}` : 'email delivery failed',
    };
};
