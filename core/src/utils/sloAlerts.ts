import { reliabilityAlertsTotal } from './metrics';
import { emitReliabilityAlert } from './reliabilityAlerts';

export const emitSloBreach = async (
    type: string,
    summary: string,
    metadata: Record<string, unknown>,
    severity: 'critical' | 'high' | 'warning' = 'high'
): Promise<void> => {
    reliabilityAlertsTotal.labels(type, severity).inc();
    await emitReliabilityAlert({
        type,
        title: 'SLO threshold breached',
        severity,
        summary,
        service: 'api-runtime',
        module: 'slo-monitor',
        dedupeKey: type.toLowerCase(),
        metadata,
    });
};

export const emitSloRecovery = async (
    type: string,
    summary: string,
    metadata: Record<string, unknown>
): Promise<void> => {
    reliabilityAlertsTotal.labels(type, 'info').inc();
    await emitReliabilityAlert({
        type,
        title: 'SLO recovered',
        severity: 'info',
        summary,
        service: 'api-runtime',
        module: 'slo-monitor',
        dedupeKey: type.toLowerCase(),
        metadata,
    });
};
