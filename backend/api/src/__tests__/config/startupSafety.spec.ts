import { assertCriticalStartupReadiness, runCatalogApprovalStatusMigration } from '@esparex/core';
import { bootstrap } from '../../server';

jest.mock('@esparex/core', () => ({
    env: { NODE_ENV: 'test', ENABLE_SCHEDULER: false, RUN_SCHEDULERS: false },
    logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
    connectDB: jest.fn(),
    waitForRedisReady: jest.fn(),
    warmAllCaches: jest.fn(),
    validateMetadataHealth: jest.fn(),
    initializeEventDispatcher: jest.fn(),
    assertCriticalStartupReadiness: jest.fn(),
    runCatalogApprovalStatusMigration: jest.fn(),
    startSystemMonitor: jest.fn()
}));
jest.mock('@esparex/core/domains/fraud', () => ({ assertDuplicateRolloutReadiness: jest.fn() }));
jest.mock('@esparex/core/domains/identity', () => ({ countLiveAdmins: async () => 1 }));
jest.mock('../../middleware/metricsMiddleware', () => ({ initializeDatabaseMonitoring: jest.fn() }));
jest.mock('../../reliabilityProbe', () => ({ startReliabilityProbeLoop: jest.fn() }));
jest.mock('../../cron/geoAudit', () => ({ startGeoAuditCron: jest.fn() }));
jest.mock('../../cron/fraudEscalation', () => ({ startFraudEscalationCron: jest.fn() }));

it('checks readiness without backfilling approval on API startup', async () => {
    await expect(bootstrap()).resolves.toEqual({ shouldRunSchedulers: false });
    expect(assertCriticalStartupReadiness).toHaveBeenCalledTimes(1);
    expect(runCatalogApprovalStatusMigration).not.toHaveBeenCalled();
});
