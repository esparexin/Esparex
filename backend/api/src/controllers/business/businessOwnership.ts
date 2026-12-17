import { normalizeRole, isAdminRole } from '@esparex/core';
import { Request, Response } from 'express';
import * as businessCoreService from '@esparex/core';
import { sendErrorResponse } from "../../utils/errorResponse";

export async function verifyBusinessOwnership(req: Request, res: Response, id: string) {
    const user = req.user;
    if (!user) {
        sendErrorResponse(req, res, 401, 'Unauthorized');
        return { business: null, user: null };
    }

    const business = await businessCoreService.getBusinessById(id);
    if (!business) {
        sendErrorResponse(req, res, 404, 'Business not found');
        return { business: null, user: null };
    }

    const userRole = normalizeRole(user.role);
    const isAdminUser = isAdminRole(userRole);

    if (business.userId.toString() !== user._id.toString() && !isAdminUser) {
        sendErrorResponse(req, res, 403, 'Unauthorized');
        return { business: null, user: null };
    }

    return { business, user };
}
