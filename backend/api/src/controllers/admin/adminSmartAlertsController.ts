import { AdminSmartAlertsEnvelopeSchema, SmartAlertLogsEnvelopeSchema } from '@esparex/contracts';
import { Request, Response } from "express";
import { getPaginationParams, sendAdminError, sendSuccessResponse, getActorId, buildLogFn } from '../../utils/adminBaseController';
import {
    type AdminAlertQuery,
    getAlertDeliveryLogs,
    adminBulkResendAlertWarnings as bulkResendAlertWarnings,
    deleteSmartAlertMutation,
    getAllSmartAlerts as getAllSmartAlertsFromQueryService,
} from "@esparex/core/domains/notifications";

function adminAlertPage(
    load: (query: AdminAlertQuery) => Promise<{ items: unknown[]; total: number }>,
    schema: typeof SmartAlertLogsEnvelopeSchema | typeof AdminSmartAlertsEnvelopeSchema,
) {
    return async (req: Request, res: Response) => {
        try {
            const { page, limit, skip } = getPaginationParams(req);
            const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
            const { items, total } = await load({ skip, limit, q });
            return sendSuccessResponse(res, {
                items,
                pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
            }, { schema });
        } catch (error) {
            return sendAdminError(req, res, error);
        }
    };
}

export const getSmartAlertLogs = adminAlertPage(getAlertDeliveryLogs, SmartAlertLogsEnvelopeSchema);
export const getAllSmartAlerts = adminAlertPage(getAllSmartAlertsFromQueryService, AdminSmartAlertsEnvelopeSchema);

/**
 * DELETE /api/v1/admin/smart-alerts/:id
 * Delete a smart alert by ID — admin-only, restores user wallet slot if active.
 */
export async function deleteSmartAlertById(req: Request, res: Response) {
    try {
        const id = req.params.id as string;
        if (!id) return sendAdminError(req, res, "Missing ID", 400);
        const logFn = buildLogFn(req);
        
        const result = await deleteSmartAlertMutation({
            alertId: id,
            admin: req.admin ? { id: req.admin._id?.toString(), _id: req.admin._id?.toString() } : (req.user ? { id: req.user.id, _id: req.user._id?.toString() } : undefined),
        });

        await logFn('delete', 'SmartAlert', id, { reason: 'Admin deletion' });
        return sendSuccessResponse(res, result);
    } catch (error) {
        return sendAdminError(req, res, error);
    }
}

/**
 * POST /api/v1/admin/smart-alerts/bulk-resend-warnings
 * Bulk resend expiry warnings for alerts (Max 100 per call).
 */
export async function adminBulkResendAlertWarnings(req: Request, res: Response) {
    try {
        const { ids } = req.body as { ids: string[] };
        if (!Array.isArray(ids) || ids.length === 0) {
            return sendAdminError(req, res, "A non-empty array of alert IDs is required", 400);
        }
        if (ids.length > 100) {
            return sendAdminError(req, res, "Maximum 100 alert IDs allowed per bulk request", 400);
        }

        const result = await bulkResendAlertWarnings(
            ids,
            getActorId(req),
            buildLogFn(req)
        );
        return sendSuccessResponse(res, result, 'Bulk re-send alert warnings completed');
    } catch (error) {
        return sendAdminError(req, res, error);
    }
}

