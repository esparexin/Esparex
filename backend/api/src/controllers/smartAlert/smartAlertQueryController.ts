import { logger } from '@esparex/core';
import { Request, Response } from 'express';
import { respond } from "../../utils/respond";
import { SMART_ALERT_MATCH_PAGE, type ApiResponse, SmartAlertMatchesEnvelopeSchema, SmartAlertQuotaEnvelopeSchema, SmartAlertQuotaSchema } from "@esparex/contracts";
import { sendErrorResponse } from "../../utils/errorResponse";
import { toAlertContract } from './shared';
import { getSmartAlertsForUser, getSmartAlertMatchesForUser, getSmartAlertQuotaForUser } from '@esparex/core/domains/notifications';

export const getSmartAlerts = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        const admin = req.admin as unknown;

        if (admin) {
            const alerts = await getSmartAlertsForUser();
            return res.json(respond<ApiResponse<unknown>>({
                success: true,
                data: alerts.map((alert) => toAlertContract(alert))
            }));
        }

        if (user) {
            const userId = String(user.id || user._id);
            const [alerts, quota] = await Promise.all([
                getSmartAlertsForUser(userId),
                getSmartAlertQuotaForUser(userId),
            ]);
            return res.json(respond({
                success: true,
                data: alerts.map((alert) => toAlertContract(alert)),
                quota: SmartAlertQuotaSchema.parse(quota),
            }));
        }

        sendErrorResponse(req, res, 401, 'Unauthorized');
    } catch (error: unknown) {
        logger.error('Error fetching smart alerts:', error);
        sendErrorResponse(req, res, 500, 'Unable to load smart alerts');
    }
};

export const getSmartAlertQuota = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            return sendErrorResponse(req, res, 401, 'Unauthorized');
        }

        const userId = String(user.id || user._id);
        const quota = await getSmartAlertQuotaForUser(userId);

        const payload = respond({ success: true, data: quota });
        return res.json(SmartAlertQuotaEnvelopeSchema.parse(payload));
    } catch (error: unknown) {
        logger.error('Error fetching smart alert quota:', error);
        return sendErrorResponse(req, res, 500, 'Unable to load smart alert quota');
    }
};

export const getSmartAlertMatches = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            return sendErrorResponse(req, res, 401, 'Unauthorized');
        }

        const userId = String(user.id || user._id);
        const page = parseInt(String(req.query.page), 10) || SMART_ALERT_MATCH_PAGE.page;
        const limit = parseInt(String(req.query.limit), 10) || SMART_ALERT_MATCH_PAGE.limit;
        const alertId = typeof req.query.alertId === 'string' ? req.query.alertId : undefined;

        const result = await getSmartAlertMatchesForUser(userId, { page, limit, alertId });

        const payload = respond({ success: true, data: result });
        return res.json(SmartAlertMatchesEnvelopeSchema.parse(payload));
    } catch (error: unknown) {
        logger.error('Error fetching smart alert matches:', error);
        return sendErrorResponse(req, res, 500, 'Unable to load smart alert matches');
    }
};
