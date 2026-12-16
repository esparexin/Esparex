import { reliabilityAlertsTotal } from './metrics';
import { emitReliabilityAlert } from './reliabilityAlerts';
import { incrementWindowCounter, apiUsageCounters, apiUsageWindowMs, apiUsageThreshold, rateLimitCounters, rateLimitAbuseThreshold, otpCounters, otpAbuseWindowMs, otpAbuseThreshold, repeatedFailureCounters, repeatedFailureWindowMs, repeatedFailureThreshold } from './signalCounters';

type SecuritySnapshot = {
    apiSpikeSignals: number;
    rateLimitAbuseSignals: number;
    otpAbuseSignals: number;
    repeatedFailureSignals: number;
    lastUpdatedAt: string | null;
};

const securitySnapshot: SecuritySnapshot = {
    apiSpikeSignals: 0,
    rateLimitAbuseSignals: 0,
    otpAbuseSignals: 0,
    repeatedFailureSignals: 0,
    lastUpdatedAt: null,
};

const touchSnapshot = (): void => {
    securitySnapshot.lastUpdatedAt = new Date().toISOString();
};

const emitSecurityAlert = async (
    type: string,
    summary: string,
    metadata: Record<string, unknown>,
    severity: 'critical' | 'high' | 'warning' = 'high'
): Promise<void> => {
    reliabilityAlertsTotal.labels(type, severity).inc();
    await emitReliabilityAlert({
        type,
        title: 'Security anomaly detected',
        severity,
        summary,
        service: 'api-runtime',
        module: 'security-monitoring',
        dedupeKey: `${type}:${String(metadata.signalKey || '')}`,
        metadata,
    });
};

export const recordApiUsageSignal = (input: {
    method: string;
    route: string;
    ip: string;
    userId?: string;
}): void => {
    const signalKey = `${input.method}:${input.route}:${input.ip}`;
    const count = incrementWindowCounter(apiUsageCounters, signalKey, apiUsageWindowMs);
    touchSnapshot();
    if (count < apiUsageThreshold) return;

    securitySnapshot.apiSpikeSignals += 1;
    void emitSecurityAlert('SECURITY_API_USAGE_SPIKE', 'Unusual API usage spike detected', {
        signalKey,
        route: input.route,
        method: input.method,
        ip: input.ip,
        userId: input.userId,
        count,
        windowMs: apiUsageWindowMs,
        threshold: apiUsageThreshold,
    }, 'high');
};

export const recordRateLimitSignal = (input: {
    path: string;
    ip: string;
    bucket: string;
    code?: string;
    userId?: string;
}): void => {
    const signalKey = `${input.path}:${input.ip}:${input.bucket}`;
    const count = incrementWindowCounter(rateLimitCounters, signalKey, apiUsageWindowMs);
    touchSnapshot();
    if (count < rateLimitAbuseThreshold) return;

    securitySnapshot.rateLimitAbuseSignals += 1;
    void emitSecurityAlert('SECURITY_RATE_LIMIT_ABUSE', 'Repeated rate-limit abuse detected', {
        signalKey,
        path: input.path,
        ip: input.ip,
        bucket: input.bucket,
        code: input.code,
        userId: input.userId,
        count,
        windowMs: apiUsageWindowMs,
        threshold: rateLimitAbuseThreshold,
    }, 'warning');
};

export const recordOtpAbuseSignal = (input: {
    mobileSuffix: string;
    reason: 'invalid_otp' | 'locked' | 'rate_limited';
    userId?: string;
}): void => {
    const signalKey = `${input.mobileSuffix}:${input.reason}`;
    const count = incrementWindowCounter(otpCounters, signalKey, otpAbuseWindowMs);
    touchSnapshot();
    if (count < otpAbuseThreshold) return;

    securitySnapshot.otpAbuseSignals += 1;
    void emitSecurityAlert('SECURITY_OTP_ABUSE', 'OTP abuse pattern detected', {
        signalKey,
        mobileSuffix: input.mobileSuffix,
        reason: input.reason,
        userId: input.userId,
        count,
        windowMs: otpAbuseWindowMs,
        threshold: otpAbuseThreshold,
    }, 'high');
};

export const recordRepeatedFailureSignal = (input: {
    path: string;
    ip: string;
    statusCode: number;
    userId?: string;
}): void => {
    if (input.statusCode < 500) return;
    const signalKey = `${input.path}:${input.ip}`;
    const count = incrementWindowCounter(repeatedFailureCounters, signalKey, repeatedFailureWindowMs);
    touchSnapshot();
    if (count < repeatedFailureThreshold) return;

    securitySnapshot.repeatedFailureSignals += 1;
    void emitSecurityAlert('SECURITY_REPEATED_FAILURES', 'Repeated server failures detected for request path', {
        signalKey,
        path: input.path,
        ip: input.ip,
        statusCode: input.statusCode,
        userId: input.userId,
        count,
        windowMs: repeatedFailureWindowMs,
        threshold: repeatedFailureThreshold,
    }, 'high');
};

export const getSecurityMonitoringSnapshot = (): SecuritySnapshot => ({ ...securitySnapshot });
