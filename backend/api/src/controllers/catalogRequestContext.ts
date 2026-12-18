import type { Request, Response } from 'express';
import { sendErrorResponse } from '../utils/errorResponse';
import { AppError } from '@esparex/core';

export const getAdminActorId = (req: Request): string => {
    const actorId = req.admin?._id ?? req.user?._id ?? req.user?.id;
    if (!actorId) {
        throw new AppError('Unauthorized admin context', 401, 'UNAUTHORIZED_ADMIN');
    }
    return typeof actorId === 'string' ? actorId : actorId.toString();
};

export const getParamId = (req: Request, key: string = 'id'): string => {
    const value = req.params?.[key];
    if (Array.isArray(value)) {
        return value[0] ?? '';
    }
    return value ?? '';
};

export const sendControllerError = (req: Request, res: Response, error: unknown) => {
    const appError = error instanceof AppError
        ? error
        : new AppError(error instanceof Error ? error.message : 'Catalog request operation failed', 500, 'CATALOG_REQUEST_ERROR');

    return sendErrorResponse(req, res, appError.statusCode, appError.message, {
        ...(appError.code ? { code: appError.code } : {}),
        ...(appError.details !== undefined ? { details: appError.details } : {}),
    });
};
