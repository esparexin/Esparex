import logger from '../utils/logger';
import { env } from '../config/env';
import '../config/mongoosePlugins';
import './Admin';
import './Category';
import './Brand';
import './Model';
import './CatalogRequest';
import './SparePart';
import './ServiceType';
import './ScreenSize';
import './Variant';
import './Plan';
import './AdminLog';
import './AdminSession';
import './ApiKey';
import './Counter';
import './JobLog';
import './LocationEvent';
import './NotificationLog';
import './PageContent';
import './RevenueAnalytics';
import './SavedAd';
import './SavedSearch';
import './ScheduledNotification';
import './SystemConfig';
import './GoogleAdPlacement';
import './AdvertisementCampaign';
import './UserPlan';
import './UserWallet';
import './CreditRule';
import './CreditTransaction';
import './Entitlement';

import './User';
import './Ad';
import './AdMetrics';
import './Business';
import './Location';
import './AdminBoundary';
import './SmartAlert';
import './Notification';
import './Report';
// Legacy `Service` model was merged into unified `Ad` listings.
// Keep registry aligned with real model files to prevent runtime module load failures.
import './Invoice';
import './ContactSubmission';
import './Otp';
import './Transaction';
import './DuplicateEvent';
import './IdempotencyRequest';

// Chat / Messaging
import './Conversation';
import './ChatMessage';
import './ChatReport';
import './BlockedUser';
import './FraudScore';
import './AdImage';
import './AdminMetrics';
import './AlertDeliveryLog';
import './Boost';
import './FraudSignal';
import './Geofence';
import './LocationAnalytics';
import './PhoneRequest';
import './PhoneRevealLog';
import './RankingTelemetry';
import './StatusHistory';

import { getUserConnection, getAdminConnection } from '../config/db';
import { getIndexAuditTargets } from '../db/indexAuditTargets';
import { auditIndexDrift, governSchema, runStartupIndexAudit } from '../db/indexGovernance';

if (env.NODE_ENV !== 'test') {
    logger.info('All Mongoose models registered. Initializing Index Governance Audit...');

    const userConn = getUserConnection();
    const adminConn = getAdminConnection();
    const auditTargets = getIndexAuditTargets([
        { scope: 'user', connection: userConn },
        { scope: 'admin', connection: adminConn },
    ]);

    if (auditTargets.length === 1 && userConn === adminConn) {
        logger.info('[Index Governance] Unified DB detected. Auditing shared model registry once.');
    }

    auditTargets.forEach(({ scope, connection }) => {
        Object.entries(connection.models).forEach(([name, model]) => {
            governSchema(model.schema as Parameters<typeof governSchema>[0], { scope, collectionName: name });
        });
    });

    runStartupIndexAudit();
    if (env.AUDIT_INDEX_DRIFT && !env.ALLOW_BOOT_AUTO_INDEX) {
        const inspect = async () => {
            const findings = await auditIndexDrift(auditTargets);
            for (const finding of findings) logger.warn('[Index Governance] Review required', finding);
            logger.info('[Index Governance] Database comparison finished', { findings: findings.length });
        };
        const whenOpen = (conn: typeof userConn) => conn.readyState === 1
            ? Promise.resolve()
            : new Promise<void>(resolve => conn.once('open', resolve));
        void Promise.all([whenOpen(userConn), whenOpen(adminConn)]).then(inspect)
            .catch(() => logger.error('[Index Governance] Database comparison unavailable'));
    }
}
