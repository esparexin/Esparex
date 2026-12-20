import { Request, Response } from 'express';
import { sendSuccessResponse, sendAdminError, getPaginationParams, sendPaginatedResponse, buildLogFn, getActorId } from '../../utils/adminBaseController';
import { serializeBusinessForAdmin } from '@esparex/core';
import * as adminBusinessService from '@esparex/core';
import { normalizeBusinessStatus } from '@esparex/core';
import { BUSINESS_STATUS } from "@esparex/contracts";

export { adminBulkApproveBusinesses, adminBulkRejectBusinesses, adminBulkDeactivateBusinesses, adminBulkExpireBusinesses, adminBulkRenewBusinesses, adminBulkResendBusinessWarnings } from './adminBusinessBulkController';
// ---------------------------------------------------------
// Controllers
// ---------------------------------------------------------
export const getBusinessOverview = async (req: Request, res: Response) => {
    try {
        const overview = await adminBusinessService.getBusinessOverview();
        sendSuccessResponse(res, overview);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const getBusinessAccounts = async (req: Request, res: Response) => {
    try {
        const { page, limit, skip } = getPaginationParams(req);
        const status = typeof req.query.status === 'string' ? req.query.status : undefined;
        const locationId = typeof req.query.locationId === 'string' ? req.query.locationId.trim() : undefined;
        const search = typeof (req.query.q || req.query.search) === 'string' ? String(req.query.q || req.query.search).trim() : undefined;
        const expiringIn3Days = typeof req.query.expiringIn3Days === 'string' ? req.query.expiringIn3Days : undefined;
        const warningSent = typeof req.query.warningSent === 'string' ? req.query.warningSent : undefined;
        const warningNotSent = typeof req.query.warningNotSent === 'string' ? req.query.warningNotSent : undefined;
        const includeDeleted = typeof req.query.includeDeleted === 'string' ? req.query.includeDeleted : undefined;

        const { items, total } = await adminBusinessService.getAdminBusinessAccounts({
            status,
            locationId,
            search,
            expiringIn3Days,
            warningSent,
            warningNotSent,
            includeDeleted,
            skip,
            limit,
        });
        return sendPaginatedResponse(res, { items, total, page, limit });
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const getBusinessAccountById = async (req: Request, res: Response) => {
    try {
        const business = await adminBusinessService.getAdminBusinessById(req.params.id as string);
        if (!business) {
            return sendAdminError(req, res, 'Business not found', 404);
        }
        sendSuccessResponse(res, serializeBusinessForAdmin(business));
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const approveBusinessAccount = async (req: Request, res: Response) => {
    try {
        const business = await adminBusinessService.approveAdminBusiness(
            req.params.id as string,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, serializeBusinessForAdmin(business), 'Business approved successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const rejectBusinessAccount = async (req: Request, res: Response) => {
    try {
        const rejectBody = req.body as { reason?: unknown };
        const reason = typeof rejectBody.reason === 'string' ? rejectBody.reason.trim() : '';
        const business = await adminBusinessService.rejectAdminBusiness(
            req.params.id as string,
            reason,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, serializeBusinessForAdmin(business), 'Business rejected');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const updateBusinessStatus = async (req: Request, res: Response) => {
    try {
        const statusBody = req.body as { status?: unknown; reason?: unknown };
        const rawStatus = typeof statusBody.status === 'string' ? statusBody.status.trim() : '';
        const status = normalizeBusinessStatus(rawStatus);
        const reason = typeof statusBody.reason === 'string' ? statusBody.reason.trim() : '';

        if (status === BUSINESS_STATUS.LIVE || status === BUSINESS_STATUS.ACTIVE) {
            return approveBusinessAccount(req, res);
        }

        if (status === BUSINESS_STATUS.REJECTED) {
            if (!reason) (req.body as Record<string, unknown>).reason = 'Rejected by admin';
            return rejectBusinessAccount(req, res);
        }

        if (status === BUSINESS_STATUS.SUSPENDED) {
            const business = await adminBusinessService.suspendAdminBusiness(
                req.params.id as string,
                reason,
                getActorId(req),
                buildLogFn(req)
            );
            return sendSuccessResponse(res, serializeBusinessForAdmin(business), 'Business suspended successfully');
        }

        return sendAdminError(req, res, `Invalid status. Allowed: ${BUSINESS_STATUS.ACTIVE}, ${BUSINESS_STATUS.REJECTED}, ${BUSINESS_STATUS.SUSPENDED}`, 400);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const updateBusinessByAdmin = async (req: Request, res: Response) => {
    try {
        const business = await adminBusinessService.updateAdminBusinessFields(
            req.params.id as string,
            req.body as Record<string, unknown>,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, serializeBusinessForAdmin(business), 'Business updated successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const deleteBusinessAccount = async (req: Request, res: Response) => {
    try {
        await adminBusinessService.deleteAdminBusiness(
            req.params.id as string,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, { deleted: true }, 'Business deleted successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const renewBusinessAccount = async (req: Request, res: Response) => {
    try {
        const business = await adminBusinessService.renewAdminBusiness(
            req.params.id as string,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, serializeBusinessForAdmin(business), 'Business renewed successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const expireBusinessAccount = async (req: Request, res: Response) => {
    try {
        const business = await adminBusinessService.expireAdminBusiness(
            req.params.id as string,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, serializeBusinessForAdmin(business), 'Business marked as expired');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};
