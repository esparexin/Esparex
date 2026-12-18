import { Request, Response } from 'express';
import { sendSuccessResponse, sendAdminError, buildLogFn, getActorId } from '../../utils/adminBaseController';
import * as adminBusinessService from '@esparex/core';

export const adminBulkApproveBusinesses = async (req: Request, res: Response) => {
    try {
        const { ids } = req.body as { ids?: string[] };
        if (!Array.isArray(ids) || !ids.length) {
            return sendAdminError(req, res, 'IDs array is required', 400);
        }
        const count = await adminBusinessService.adminBulkApproveBusinesses(
            ids,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, { approvedCount: count }, `${count} businesses approved successfully`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const adminBulkRejectBusinesses = async (req: Request, res: Response) => {
    try {
        const { ids, reason } = req.body as { ids?: string[]; reason?: string };
        if (!Array.isArray(ids) || !ids.length) {
            return sendAdminError(req, res, 'IDs array is required', 400);
        }
        const finalReason = typeof reason === 'string' ? reason.trim() : 'Rejected by admin';
        const count = await adminBusinessService.adminBulkRejectBusinesses(
            ids,
            finalReason,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, { rejectedCount: count }, `${count} businesses rejected`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const adminBulkDeactivateBusinesses = async (req: Request, res: Response) => {
    try {
        const { ids } = req.body as { ids?: string[] };
        if (!Array.isArray(ids) || !ids.length) {
            return sendAdminError(req, res, 'IDs array is required', 400);
        }
        const count = await adminBusinessService.adminBulkDeactivateBusinesses(
            ids,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, { deactivatedCount: count }, `${count} businesses deactivated`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const adminBulkExpireBusinesses = async (req: Request, res: Response) => {
    try {
        const { ids } = req.body as { ids?: string[] };
        if (!Array.isArray(ids) || !ids.length) {
            return sendAdminError(req, res, 'IDs array is required', 400);
        }
        const count = await adminBusinessService.adminBulkExpireBusinesses(
            ids,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, { expiredCount: count }, `${count} businesses marked as expired`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const adminBulkRenewBusinesses = async (req: Request, res: Response) => {
    try {
        const { ids } = req.body as { ids?: string[] };
        if (!Array.isArray(ids) || !ids.length) {
            return sendAdminError(req, res, 'IDs array is required', 400);
        }
        const count = await adminBusinessService.adminBulkRenewBusinesses(
            ids,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, { renewedCount: count }, `${count} businesses renewed successfully`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const adminBulkResendBusinessWarnings = async (req: Request, res: Response) => {
    try {
        const { ids } = req.body as { ids: string[] };
        const result = await adminBusinessService.adminBulkResendBusinessWarnings(
            ids,
            getActorId(req),
            buildLogFn(req)
        );
        return sendSuccessResponse(res, result, 'Bulk re-send business warnings completed');
    } catch (error) {
        return sendAdminError(req, res, error);
    }
};
