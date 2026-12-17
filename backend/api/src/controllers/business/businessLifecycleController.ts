import { logger } from '@esparex/core';
import { ApiResponse } from "@esparex/contracts";
import { normalizeRole, isAdminRole } from '@esparex/core';
import { respond } from "../../utils/respond";
import { Request, Response } from 'express';
import * as businessLifecycleService from '@esparex/core';
import { getSingleParam } from '../../utils/requestParams';
import { sendErrorResponse } from "../../utils/errorResponse";
import { ActorTypeValue } from "@esparex/contracts";
import { verifyBusinessOwnership } from './businessOwnership';

/**
 * Withdraw/cancel a pending business application.
 * DELETE /api/v1/businesses/me
 */
export const withdrawBusiness = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            sendErrorResponse(req, res, 401, 'Unauthorized');
            return;
        }

        const business = await businessLifecycleService.withdrawBusiness(user._id.toString());

        if (!business) {
            sendErrorResponse(req, res, 404, 'No pending business application found', {
                code: 'NO_PENDING_APPLICATION'
            });
            return;
        }

        const response = respond<ApiResponse<{ message: string }>>({
            success: true,
            data: { message: 'Business application withdrawn successfully' },
            message: 'Application withdrawn'
        });

        res.json(response);
    } catch (error: unknown) {
        logger.error('Withdraw Business Error:', error);
        sendErrorResponse(req, res, 500, 'Failed to withdraw business application');
    }
};

export const deactivateBusiness = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            sendErrorResponse(req, res, 401, 'Unauthorized');
            return;
        }

        const business = await businessLifecycleService.deactivateBusiness(user._id.toString());
        if (!business) {
            sendErrorResponse(req, res, 404, 'No active business found to deactivate');
            return;
        }

        res.json(respond({ success: true, message: 'Business deactivated successfully' }));
    } catch (error: unknown) {
        logger.error('Deactivate Business Error:', error);
        sendErrorResponse(req, res, 500, 'Failed to deactivate business');
    }
};

export const reactivateBusiness = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            sendErrorResponse(req, res, 401, 'Unauthorized');
            return;
        }

        const business = await businessLifecycleService.reactivateBusiness(user._id.toString());
        if (!business) {
            sendErrorResponse(req, res, 404, 'No deactivated business found to reactivate');
            return;
        }

        res.json(respond({ success: true, message: 'Business reactivated successfully' }));
    } catch (error: unknown) {
        logger.error('Reactivate Business Error:', error);
        sendErrorResponse(req, res, 500, 'Failed to reactivate business');
    }
};

export const closeBusiness = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        if (!user) {
            sendErrorResponse(req, res, 401, 'Unauthorized');
            return;
        }

        const business = await businessLifecycleService.closeBusiness(user._id.toString());
        if (!business) {
            sendErrorResponse(req, res, 404, 'No active business found to close');
            return;
        }

        res.json(respond({ success: true, message: 'Business closed successfully. User role reverted to default.' }));
    } catch (error: unknown) {
        logger.error('Close Business Error:', error);
        sendErrorResponse(req, res, 500, 'Failed to close business');
    }
};

export const renewBusiness = async (req: Request, res: Response) => {
    try {
        const id = getSingleParam(req, res, 'id', { error: 'Invalid Business ID format' });
        if (!id) return;

        const { business, user } = await verifyBusinessOwnership(req, res, id);
        if (!business || !user) return;

        const role = normalizeRole(user.role);
        const actorType: ActorTypeValue = isAdminRole(role) ? 'admin' : 'user';
        const updated = await businessLifecycleService.renewBusiness(id, {
            type: actorType,
            id: user._id.toString()
        });

        res.json(respond({ success: true, data: updated, message: 'Business renewed successfully' }));
    } catch (error: unknown) {
        logger.error('Renew Business Error:', error);
        sendErrorResponse(req, res, 500, 'Failed to renew business');
    }
};
