import type { ClientSession } from 'mongoose';
import type { AdminAlertQuery } from './SmartAlertQueryService';
import { SMART_ALERT_BATCH_SIZE, adminAlertFilter, deliveryAd, deliveryAlert } from './SmartAlertMatchUtils';
import SmartAlert from '../../../models/SmartAlert';
import AlertDeliveryLog, { type IAlertDeliveryLog } from '../../../models/AlertDeliveryLog';
import logger from '../../../utils/logger';
import { formatAppDate } from '@esparex/shared';
import { dispatchTemplatedNotification } from './NotificationService';
import type { AdminLogFn } from '../../../utils/adminLogger';
import { AppError } from '../../../shared-kernel/errors/AppError';

export { findMatchingGeoAlerts, processAdForAlerts } from './SmartAlertMatching';
// A write conflict retries the read on the alert's own connection. Only committed
// transitions are eligible for expiry notifications and audit logging.
const expireBatch = (now: Date) => SmartAlert.db.transaction(async session => {
    const due = { isActive: true, expiresAt: { $lte: now } };
    const alerts = await SmartAlert.find(due).select('_id userId name expiresAt')
        .sort({ _id: 1 }).limit(SMART_ALERT_BATCH_SIZE).session(session).lean();
    if (!alerts.length) return alerts;

    const result = await SmartAlert.updateMany(
        { ...due, _id: { $in: alerts.map(alert => alert._id) } },
        {
            $set: { isActive: false, status: 'expired', expiredAt: now },
            $push: { timeline: { status: 'expired', timestamp: now, reason: 'Automated search alert expiry' } },
        },
        { session },
    );
    if (result.modifiedCount !== alerts.length) throw new Error('Smart Alert expiry batch changed');
    return alerts;
});

export const expireSmartAlerts = async () => {
    const now = new Date();
    const expiring = await expireBatch(now);
    if (!expiring.length) return expiring;

    // Single AdminLog.insertMany for the entire batch (was N×AdminLog.create)
    try {
        const AdminLog = (await import('../../../models/AdminLog')).default;
        await AdminLog.insertMany(
            expiring.map(alert => ({
                action: 'automated_expiry',
                targetType: 'SmartAlert',
                targetId: alert._id,
                metadata: {
                    userId: alert.userId,
                    expiresAt: alert.expiresAt,
                    reason: 'Automated search alert expiry',
                },
            }))
        );
    } catch (logErr) {
        // AdminLog write failure must not block the expiry job
        logger.error('[SmartAlertCleanup] Failed to write AdminLog batch', {
            error: logErr instanceof Error ? logErr.message : String(logErr),
            count: expiring.length,
        });
    }

    logger.info('[SmartAlertCleanup] Expired alerts batch complete', {
        count: expiring.length,
    });

    return expiring;
};

export const getAlertDeliveryLogs = async ({ skip, limit, q }: AdminAlertQuery) => {
    const query = AlertDeliveryLog.aggregate<{ items: IAlertDeliveryLog[]; counts: { total: number }[] }>();
    if (q?.trim()) {
        query.lookup({
            from: SmartAlert.collection.name,
            localField: 'alertId',
            foreignField: '_id',
            pipeline: [{ $match: adminAlertFilter(q) }, { $project: { _id: 1 } }],
            as: 'matched',
        }).match({ 'matched.0': { $exists: true } }).project({ matched: 0 });
    }

    const [page] = await query.facet({
        items: [{ $sort: { deliveredAt: -1, _id: -1 } }, { $skip: skip }, { $limit: limit }],
        counts: [{ $count: 'total' }],
    });
    const items = await AlertDeliveryLog.populate(page.items, [
        { path: 'alertId', select: 'name criteria', transform: deliveryAlert, options: { lean: true } },
        { path: 'adId', select: 'title price location status', transform: deliveryAd, options: { lean: true } },
    ]);
    return { items, total: page.counts[0]?.total ?? 0 };
};

// ── Typed model wrapper for controller shared files ───────────────────────────
export type SmartAlertDocument = {
    _id?: unknown;
    userId: { toString: () => string } | string;
    isActive: boolean;
    expiresAt?: Date;
    save: () => Promise<unknown>;
} & Record<string, unknown>;

export type SmartAlertQuery = Promise<SmartAlertDocument[]> & {
    sort: (sortBy: Record<string, 1 | -1>) => SmartAlertQuery;
    skip: (n: number) => SmartAlertQuery;
    limit: (n: number) => SmartAlertQuery;
};

const rawSmartAlertModel: unknown = SmartAlert;

export const SmartAlertModel = rawSmartAlertModel as {
    countDocuments: (query: Record<string, unknown>) => Promise<number>;
    create: (payload: Record<string, unknown>[], options: { session?: ClientSession }) => Promise<SmartAlertDocument[]>;
    find: (query: Record<string, unknown>) => SmartAlertQuery;
    findById: (id: string) => Promise<SmartAlertDocument | null>;
    findByIdAndDelete: (id: string) => Promise<unknown>;
};

export const adminBulkResendAlertWarnings = async (
    ids: string[],
    actorId: string,
    logFn: AdminLogFn
) => {
    if (!Array.isArray(ids) || ids.length === 0) {
        throw new AppError('A non-empty list of alert IDs is required', 400);
    }

    // Batch-fetch all alerts in a single query (was N×SmartAlert.findById)
    const alerts = await SmartAlert.find({ _id: { $in: ids } }).lean();
    const alertMap = new Map(alerts.map(a => [String(a._id), a]));

    const now = new Date();
    const results = [];
    const bulkOps: Parameters<typeof SmartAlert.bulkWrite>[0] = [];

    for (const id of ids) {
        const alert = alertMap.get(id);
        try {
            if (!alert) throw new AppError('Alert not found', 404);

            await dispatchTemplatedNotification(
                alert.userId.toString(),
                'SYSTEM',
                'SMART_ALERT_EXPIRY_WARNING_3D',
                {
                    name: (alert.name as string) || 'Saved Search',
                    date: alert.expiresAt ? formatAppDate(alert.expiresAt as Date) : 'N/A'
                },
                { alertId: String(alert._id) }
            );

            bulkOps.push({
                updateOne: {
                    filter: { _id: alert._id },
                    update: { $set: { expiryWarningSentAt: now, expiryWarningCount: ((alert.expiryWarningCount as number) || 0) + 1, lastExpiryWarningChannel: 'in-app' } },
                },
            });

            await logFn('expiry_warning_resent', 'SmartAlert', id, { subType: 'SmartAlert', adminId: actorId });
            results.push({ id, success: true });
        } catch (error) {
            results.push({ id, success: false, message: error instanceof Error ? error.message : String(error) });
        }
    }

    if (bulkOps.length > 0) await SmartAlert.bulkWrite(bulkOps);
    return { processedCount: ids.length, successCount: results.filter(r => r.success).length, errorCount: results.filter(r => !r.success).length, results };
};

export const deleteSmartAlert = async (id: string) => SmartAlert.findByIdAndDelete(id);
