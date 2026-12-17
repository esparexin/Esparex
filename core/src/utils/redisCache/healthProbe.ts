import { client, isConnected, cacheMetrics } from './config';
import { withTimeout } from '../resilience';
import { REDIS_PROBE_TIMEOUT_MS, REDIS_HEALTH_PROBE_TTL_SECONDS, CACHE_NAMESPACES } from './constants';

const buildProbeKey = (): string => `${CACHE_NAMESPACES.SYSTEM}:health:probe:${Date.now().toString(36)}:${Math.random().toString(36).slice(2, 8)}`;

export const getRedisHealthProbe = async (): Promise<{
    connected: boolean; pingOk: boolean; roundTripOk: boolean; latencyMs: number | null; error?: string;
}> => {
    const { reliabilityAlertsTotal } = await import('../metrics');
    const { emitReliabilityAlert } = await import('../reliabilityAlerts');

    if (!isConnected) {
        reliabilityAlertsTotal.labels('REDIS_DOWN', 'critical').inc();
        void emitReliabilityAlert({
            type: 'REDIS_DOWN', title: 'Redis is unavailable', severity: 'critical',
            summary: 'Redis client is disconnected', dedupeKey: 'redis_down',
            metadata: { redisMode: process.env.REDIS_MODE, connected: isConnected },
        });
        return { connected: false, pingOk: false, roundTripOk: false, latencyMs: null, error: 'Redis client is disconnected' };
    }

    const probeKey = buildProbeKey();
    const probeValue = Date.now().toString(36);
    const startedAt = Date.now();

    try {
        const pong = await withTimeout(client.ping(), REDIS_PROBE_TIMEOUT_MS, 'Redis ping probe');
        const pingOk = pong === 'PONG';
        await withTimeout(client.set(probeKey, probeValue, 'EX', REDIS_HEALTH_PROBE_TTL_SECONDS), REDIS_PROBE_TIMEOUT_MS, 'Redis probe set');
        const readBack = await withTimeout(client.get(probeKey), REDIS_PROBE_TIMEOUT_MS, 'Redis probe get');
        await withTimeout(client.del(probeKey), REDIS_PROBE_TIMEOUT_MS, 'Redis probe del');
        const roundTripOk = readBack === probeValue;
        if (!(pingOk && roundTripOk)) {
            reliabilityAlertsTotal.labels('REDIS_DEGRADED', 'high').inc();
            void emitReliabilityAlert({
                type: 'REDIS_DEGRADED', title: 'Redis health probe degraded', severity: 'high',
                summary: 'Redis ping or round-trip probe failed', dedupeKey: 'redis_degraded', metadata: { pingOk, roundTripOk },
            });
        }
        return { connected: true, pingOk, roundTripOk, latencyMs: Date.now() - startedAt };
    } catch (error: unknown) {
        cacheMetrics.errors++;
        reliabilityAlertsTotal.labels('REDIS_DOWN', 'critical').inc();
        void emitReliabilityAlert({
            type: 'REDIS_DOWN', title: 'Redis probe failed', severity: 'critical',
            summary: 'Redis health probe operation failed', dedupeKey: 'redis_probe_failure',
            metadata: { error: error instanceof Error ? error.message : String(error) },
        });
        return { connected: true, pingOk: false, roundTripOk: false, latencyMs: Date.now() - startedAt, error: error instanceof Error ? error.message : String(error) };
    }
};
