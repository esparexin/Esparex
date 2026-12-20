import type { AdminAlertQuery } from './SmartAlertQueryService';
import { adminAlertFilter, deliveryAd, deliveryAlert } from './SmartAlertMatchUtils';
import SmartAlert from '../../../models/SmartAlert';
import AlertDeliveryLog, { type IAlertDeliveryLog } from '../../../models/AlertDeliveryLog';
import logger from '../../../utils/logger';
import { formatAppDate } from '@esparex/shared';
import { dispatchTemplatedNotification } from './NotificationService';
import type { AdminLogFn } from '../../../utils/adminLogger';
import { AppError } from '../../../shared-kernel/errors/AppError';

export { findMatchingGeoAlerts, processAdForAlerts } from './SmartAlertMatching';
/**
 * Automatically deactivate Smart Alerts that have passed their expiresAt date.
 *
 * Performance: uses bulkWrite + insertMany instead of N×alert.save() + N×AdminLog.create()
 * to eliminate N+1 write patterns.
 */
export const expireSmartAlerts = async () => {
    const now = new Date();
    const expiring = await SmartAlert.find({
        isActive: true,
        expiresAt: { $lt: now }
    }).lean();

    if (!expiring.length) return [];

    // Batch update all expired alerts in a single bulkWrite
    const bulkOps = expiring.map(alert => ({
        updateOne: {
            filter: { _id: alert._id },
            update: {
                $set: {
                    isActive: false,
                    status: 'expired',
                    expiredAt: now,
                },
                $push: {
                    timeline: {
                        status: 'expired',
                        timestamp: now,
                        reason: 'Automated search alert expiry',
                    },
                },
            },
        },
    }));

    await SmartAlert.bulkWrite(bulkOps);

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
        alertIds: expiring.map(a => a._id),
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
    create: (payload: Record<string, unknown>) => Promise<SmartAlertDocument>;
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
