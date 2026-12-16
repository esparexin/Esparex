import { Request, Response } from 'express';
import { sendSuccessResponse, getPaginationParams, sendPaginatedResponse, sendAdminError, getActorRole, getActorId, buildLogFn } from '../../utils/adminBaseController';
import * as adminUsersService from '@esparex/core/domains/identity';
import { isValidObjectId } from '@esparex/core';

export const getAdmins = async (req: Request, res: Response) => {
    try {
        const { page, limit, skip } = getPaginationParams(req);
        const { data, total } = await adminUsersService.getAdmins({ skip, limit });
        sendPaginatedResponse(res, data, total, page, limit);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const getAdminById = async (req: Request, res: Response) => {
    try {
        const admin = await adminUsersService.getAdminByIdForAdmin(req.params.id as string);
        if (!admin) {
            return sendAdminError(req, res, 'Admin not found', 404);
        }
        sendSuccessResponse(res, admin);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const createAdmin = async (req: Request, res: Response) => {
    try {
        const adminObj = await adminUsersService.createAdminAccount(
            req.body as Record<string, unknown>,
            getActorRole(req),
            getActorId(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, adminObj, 'Admin created successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const updateAdmin = async (req: Request, res: Response) => {
    try {
        const targetId = typeof req.params.id === 'string' ? req.params.id : String(req.params.id ?? '');
        if (!targetId || !isValidObjectId(targetId)) {
            return sendAdminError(req, res, 'Invalid admin id', 400);
        }
        const updatedAdmin = await adminUsersService.updateAdminById(
            targetId,
            req.body as Record<string, unknown>,
            getActorId(req),
            getActorRole(req),
            buildLogFn(req)
        );
        sendSuccessResponse(res, updatedAdmin, 'Admin updated successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const deleteAdmin = async (req: Request, res: Response) => {
    try {
        const targetId = typeof req.params.id === 'string' ? req.params.id : '';
        if (!targetId || !isValidObjectId(targetId)) {
            return sendAdminError(req, res, 'Invalid admin id', 400);
        }
        await adminUsersService.softDeleteAdminById(targetId, getActorId(req), buildLogFn(req));
        sendSuccessResponse(res, null, 'Admin deleted successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const deactivateAdmin = async (req: Request, res: Response) => {
    try {
        const targetId = typeof req.params.id === 'string' ? req.params.id : '';
        if (!targetId || !isValidObjectId(targetId)) {
            return sendAdminError(req, res, 'Invalid admin id', 400);
        }
        const admin = await adminUsersService.deactivateAdminById(targetId, getActorId(req), buildLogFn(req));
        sendSuccessResponse(res, admin, 'Admin deactivated successfully');
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

export const toggleAdminStatus = async (req: Request, res: Response) => {
    try {
        const targetId = typeof req.params.id === 'string' ? req.params.id : '';
        if (!targetId || !isValidObjectId(targetId)) {
            return sendAdminError(req, res, 'Invalid admin id', 400);
        }
        const adminObj = await adminUsersService.toggleAdminStatus(targetId, getActorId(req), buildLogFn(req));
        sendSuccessResponse(res, adminObj, `Admin status updated`);
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};
