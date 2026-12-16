import { Request, Response } from 'express';
import * as userStatusService from '@esparex/core/domains/identity';
import { sendSuccessResponse, getPaginationParams, sendPaginatedResponse, sendAdminError, getActorId, buildLogFn } from '../../utils/adminBaseController';
import { USER_STATUS, UserStatusValue } from "@esparex/contracts";
import * as adminUsersService from '@esparex/core/domains/identity';
import { isValidObjectId } from '@esparex/core';

export { getAdmins, getAdminById, createAdmin, updateAdmin, deleteAdmin, deactivateAdmin, toggleAdminStatus } from './adminAccountController';
// ---------------------------------------------------------
// Controllers
// ---------------------------------------------------------
export const getUsers = async (req: Request, res: Response) => {
    try {
        const { page, limit, skip } = getPaginationParams(req);
        const search = (req.query.q || req.query.search) as string;
        const status = req.query.status as string;
        const role = req.query.role as string;
        const isVerified =
            typeof req.query.isVerified === 'boolean'
                ? req.query.isVerified
                : req.query.isVerified !== undefined
                    ? req.query.isVerified === 'true'
                    : undefined;

        const { data, total } = await adminUsersService.getUsers(
            { search, status, role, isVerified },
            { skip, limit }
        );

        sendPaginatedResponse(res, data, total, page, limit);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const getUserManagementOverview = async (req: Request, res: Response) => {
    try {
        const summary = await adminUsersService.getUserManagementOverview();
        sendSuccessResponse(res, summary);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const getUserById = async (req: Request, res: Response) => {
    try {
        const user = await adminUsersService.getUserByIdForAdmin(req.params.id as string);
        if (!user) {
            return sendAdminError(req, res, 'User not found', 404);
        }
        sendSuccessResponse(res, adminUsersService.normalizeAdminManagedUser(user));
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const verifyUser = async (req: Request, res: Response) => {
    try {
        const targetId = req.params.id as string;
        if (!isValidObjectId(targetId)) return sendAdminError(req, res, 'Invalid user id', 400);
        const { isVerified: verified } = req.body as { isVerified: boolean };
        const user = await adminUsersService.verifyUserById(
            targetId,
            verified,
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, user, 'User verification updated');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

// ADMIN MANAGEMENT
export const updateUserStatus = async (req: Request, res: Response) => {
    try {
        const { status, reason } = req.body as { status: string; reason?: string };
        const userId = req.params.id as string;

        if (!userId || !isValidObjectId(userId)) {
            return sendAdminError(req, res, 'Invalid user id', 400);
        }

        if (![USER_STATUS.LIVE as string, USER_STATUS.SUSPENDED as string, USER_STATUS.BANNED as string].includes(status)) {
            return sendAdminError(req, res, 'Invalid status', 400);
        }

        const user = await userStatusService.updateUserStatus(userId, status as UserStatusValue, {
            actor: 'ADMIN',
            logFn: buildLogFn(req),
            reason
        });

        sendSuccessResponse(res, adminUsersService.normalizeAdminManagedUser(user), `User status updated to ${status}`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};
