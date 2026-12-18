import { Request, Response } from 'express';
import { getAdminProfileById } from '@esparex/core';
import { getAdminCookieOptions } from '@esparex/core';
import { logger } from '@esparex/core';
import { sendSuccessResponse, sendAdminError } from '../../../utils/adminBaseController';
import { revokeAdminSession } from '@esparex/core/domains/identity';

/**
 * Admin logout
 */
export const adminLogout = async (req: Request, res: Response) => {
    try {
        const token = req.cookies?.admin_token as string | undefined;
        if (typeof token === 'string' && token.length > 0) {
            await revokeAdminSession(token);
        }
        res.clearCookie('admin_token', getAdminCookieOptions(0));
        res.clearCookie('admin_access_token'); // Clear the previous admin cookie
        sendSuccessResponse(res, { message: 'Logged out successfully' });
    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

/**
 * Get current logged-in admin profile
 */
export const getMe = async (req: Request, res: Response) => {
    try {
        const adminId = req.user?._id;
        if (!adminId) {
            return sendAdminError(req, res, "Unauthorized: No admin session", 401);
        }

        const admin = await getAdminProfileById(adminId);

        if (!admin) {
            return sendAdminError(req, res, "Admin not found", 401);
        }

        const adminIdStr = admin._id?.toString() || (admin as { id?: string }).id || '';
        if (!adminIdStr) {
            return sendAdminError(req, res, "Unauthorized: Invalid admin state", 401);
        }

        const firstName = admin.firstName || '';
        const lastName = admin.lastName || '';
        const fullName = `${firstName} ${lastName}`.trim();

        sendSuccessResponse(res, {
            admin: {
                ...admin,
                id: adminIdStr,
                name: fullName
            },
            role: admin.role,
            type: 'admin'
        });
    } catch (error: unknown) {
        logger.error('[AdminMeError] Failed to fetch admin profile', {
            error: error instanceof Error ? error.message : String(error)
        });
        return sendAdminError(req, res, "Unauthorized: Session lookup failed", 401);
    }
};
