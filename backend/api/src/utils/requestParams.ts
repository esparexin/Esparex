import { isValidObjectId } from '@esparex/core';
import { Request, Response } from 'express';
import { sendErrorResponse } from './errorResponse';

type ParamErrorOptions = {
    label?: string;
    error?: string;
};

export const getSingleParam = (
    req: Request,
    res: Response,
    param: string,
    options: ParamErrorOptions = {}
): string | null => {
    const raw = req.params[param];

    if (!raw || Array.isArray(raw)) {
        const message = options.error ?? `Invalid ${options.label ?? param}`;
        sendErrorResponse(req, res, 400, message);
        return null;
    }

    return raw;
};

export const getObjectIdParam = (req: Request, res: Response): string | null => {
    const id = getSingleParam(req, res, 'id');
    if (!id || isValidObjectId(id)) return id;
    sendErrorResponse(req, res, 400, 'Invalid ID Format');
    return null;
};
