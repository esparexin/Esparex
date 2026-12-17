/* global NodeJS */
import { getHealthCheckData } from './utils/health';
import { logger } from '@esparex/core';
import { resetAllOpenCircuitBreakers } from '@esparex/core';

let reliabilityProbeInterval: NodeJS.Timeout | null = null;

let previousHealthState: Record<string, string> = {};

let isFirstProbe = true;

export function startReliabilityProbeLoop() {
    if (reliabilityProbeInterval) return;
    reliabilityProbeInterval = setInterval(() => {
        void getHealthCheckData()
            .then((health) => {
                const currentServices = health.services as Record<string, string>;

                if (isFirstProbe) {
                    isFirstProbe = false;
                    for (const [service, state] of Object.entries(currentServices)) {
                        if (state === 'disabled' || state === 'skipped') {
                            logger.info(`[RELIABILITY_PROBE] ${service} is intentionally ${state} for this runtime.`);
                        } else if (state !== 'healthy') {
                            logger.warn(`[RELIABILITY_PROBE] ${service} started in state: ${state}`);
                        }
                    }
                } else {
                    for (const [service, state] of Object.entries(currentServices)) {
                        const prevState = previousHealthState[service];
                        if (prevState && prevState !== state) {
                            if (state === 'healthy') {
                                logger.info(`[RELIABILITY_PROBE] ${service} recovered: ${prevState} -> ${state}`);
                            } else if (state === 'failed' || state === 'degraded') {
                                logger.warn(`[RELIABILITY_PROBE] ${service} degraded: ${prevState} -> ${state}`);
                            } else {
                                logger.info(`[RELIABILITY_PROBE] ${service} state changed: ${prevState} -> ${state}`);
                            }
                        }
                    }
                }

                previousHealthState = { ...currentServices };

                if (health.status === 'ok') {
                    const resetCount = resetAllOpenCircuitBreakers('health_probe_ok');
                    if (resetCount > 0) {
                        logger.warn('[RELIABILITY_PROBE] circuit breakers auto-reset after recovery', {
                            resetCount,
                        });
                    }
                }
            })
            .catch((error: unknown) => {
                logger.error('[RELIABILITY_PROBE] probe execution failed', {
                    error: error instanceof Error ? error.message : String(error),
                });
            });
    }, 30_000);
    reliabilityProbeInterval.unref();
}

export function stopReliabilityProbeLoop() {
    if (reliabilityProbeInterval) {
        clearInterval(reliabilityProbeInterval);
        reliabilityProbeInterval = null;
    }
}
