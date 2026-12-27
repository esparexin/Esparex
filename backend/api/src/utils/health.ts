import { Request, Response } from 'express';
import { AVAILABILITY_MEDIA_TYPE, availabilitySchema } from '@esparex/contracts';
import { env, getHealthCheckData as coreGetHealthCheckData, isConnected, isDbReady, logger } from '@esparex/core';
import { otpHealthCheck } from '../middleware/otpGuard';

export const getHealthCheckData = coreGetHealthCheckData;

// Share work only while it is running. A completed success must never mask a new outage.
let pendingReadiness: ReturnType<typeof getHealthCheckData> | undefined;

function disconnectedState() {
    if (!isDbReady()) return 'unavailable';
    if (env.ALLOW_REDIS && !isConnected) return 'degraded';
    return undefined;
}

async function browserReadiness() {
    const disconnected = disconnectedState();
    if (disconnected) return disconnected;
    pendingReadiness ??= getHealthCheckData(false).finally(() => {
        pendingReadiness = undefined;
    });
    const health = await pendingReadiness;
    if (health.status === 'error') return 'unavailable';
    if (!health.success || health.status !== 'ok') return 'degraded';
    return disconnectedState() ?? 'ready';
}

export const healthCheckHandler = async (req: Request, res: Response) => {
    const deep = req.query.deep === 'true';
    res.vary('Accept').set('Cache-Control', 'no-store');
    // GET / remains process liveness. Explicit deep checks always run the full diagnostics.
    if (req.get('Accept') === AVAILABILITY_MEDIA_TYPE && !deep) {
        const readiness = await browserReadiness().catch(() => 'unavailable');
        const body = availabilitySchema.parse({ success: readiness === 'ready', readiness });
        return res.status(body.success ? 200 : 503).type(AVAILABILITY_MEDIA_TYPE).json(body);
    }
    try {
        if (process.env.NODE_ENV === 'development') {
            logger.info(`[Health] Ping from ${req.ip}`);
        }
        const healthData = await getHealthCheckData(deep);
        const statusCode = healthData.status === 'error' ? 503 : 200;
        const success = healthData.status !== 'error';
        // OTP readiness is informational only (liveness unchanged): it reports
        // guard status booleans so monitors can alert on dead login without
        // exposing keys, OTPs, or provider credentials. Added after the Oct 2026
        // send-otp incident stayed green on /health for ~150h.
        return res.status(statusCode).json({ ...healthData, success, otp: otpHealthCheck() });
    } catch (error) {
        return res.status(503).json({
            success: false,
            status: 'error',
            services: {
                mongo: isDbReady() ? 'healthy' : 'failed',
                redis: 'failed',
                queue: 'failed',
                worker: 'failed'
            },
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
