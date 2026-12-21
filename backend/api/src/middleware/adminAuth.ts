/**
 * ESPAREX — CANONICAL ADMIN AUTH MIDDLEWARE (SSOT)
 *
 * Single Source of Truth for all admin authentication and permission checking.
 * Extracted from:
 *   - backend/src/middleware/adminAuth.ts
 *   - backend/admin/src/middleware/adminAuth.ts
 *
 * Both workspace files now re-export from here.
 */
import { Request, Response, NextFunction } from 'express';
import { type IAdmin } from '@esparex/core';

import { getAdminCookieOptions } from '@esparex/core';
import { verifyAdminToken } from '@esparex/core';
import type { IAuthUser } from '@esparex/core';
import { sendErrorResponse } from '../utils/errorResponse';
import { Role } from "@esparex/contracts";
import { getAdminSessionTtlMs, validateAdminSession, getAdminByIdForAdmin } from '@esparex/core/domains/identity';
import { USER_STATUS } from "@esparex/contracts";
import { normalizeAdminPermission, roleGrantsPermission } from '@esparex/core';
import { setReliabilityContext } from '@esparex/core';

const extractAdminToken = (req: Request): { token: string; source: 'cookie' | 'authorization' } | null => {
    const cookieToken = req.cookies?.admin_token as string | undefined;
    if (typeof cookieToken === 'string' && cookieToken.trim().length > 0) {
        return { token: cookieToken, source: 'cookie' };
    }

    const authHeader = req.headers?.authorization;
    if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
        const bearerToken = authHeader.slice('Bearer '.length).trim();
        if (bearerToken.length > 0) {
            return { token: bearerToken, source: 'authorization' };
        }
    }

    return null;
};

const isStaticAsset = (path: string | undefined): boolean => {
    if (!path || typeof path !== 'string') return false;
    const cleanPath = path.split('?')[0];
    return (
        cleanPath === '/manifest.json' ||
        cleanPath === '/sw.js' ||
        cleanPath === '/favicon.ico' ||
        cleanPath === '/robots.txt' ||
        cleanPath.startsWith('/icons/')
    );
};

export const requireAdmin = async (req: Request, res: Response, next: NextFunction) => {
    if (isStaticAsset(req.path)) {
        return next();
    }

    const tokenData = extractAdminToken(req);
    if (!tokenData) {
        res.clearCookie('admin_token', getAdminCookieOptions(0));
        return sendErrorResponse(req, res, 401, 'Unauthorized: No token');
    }

    const { token, source } = tokenData;
    const shouldClearCookie = source === 'cookie';

    try {
        const decoded = verifyAdminToken(token) as { id?: string; role?: string; jti?: string } | null;
        if (!decoded?.id) {
            if (shouldClearCookie) {
                res.clearCookie('admin_token', getAdminCookieOptions(0));
            }
            return sendErrorResponse(req, res, 401, 'Unauthorized: Invalid token');
        }

        const activeSession = await validateAdminSession({
            adminId: decoded.id,
            token,
            tokenId: decoded.jti
        });
        if (!activeSession) {
            if (shouldClearCookie) {
                res.clearCookie('admin_token', getAdminCookieOptions(0));
            }
            return sendErrorResponse(req, res, 401, 'Unauthorized: Session expired. Please login again.');
        }

        // Phase 3b: admin read via the identity domain service (was Admin.findById direct).
        const admin: IAdmin | null = await getAdminByIdForAdmin(decoded.id);

        if (!admin || admin.status !== USER_STATUS.LIVE) {
            if (shouldClearCookie) {
                res.clearCookie('admin_token', getAdminCookieOptions(0));
            }
            return sendErrorResponse(req, res, 401, 'Unauthorized: Invalid admin');
        }

        req.admin = admin;

        const adminUser: IAuthUser = {
            _id: admin._id,
            id: admin._id?.toString() || '',
            role: admin.role || Role.ADMIN,
            isAdmin: true,
            permissions: admin.permissions || [],
            firstName: admin.firstName || '',
            lastName: admin.lastName || '',
            email: admin.email || '',
        };

        req.user = adminUser;
        setReliabilityContext({
            userId: adminUser.id || '',
            requestPath: req.originalUrl || req.url,
            method: req.method,
        });

        res.cookie('admin_token', token, getAdminCookieOptions(await getAdminSessionTtlMs()));

        next();
    } catch {
        if (shouldClearCookie) {
            res.clearCookie('admin_token', getAdminCookieOptions(0));
        }
        return sendErrorResponse(req, res, 401, 'Unauthorized: Invalid token');
    }
};

import { canManageNotifications, NOTIFICATIONS_MANAGE } from '@esparex/shared';
import { isSuperAdminRole } from '@esparex/core';
import { adminMutationLimiter } from './rateLimiter';

export const requirePermission = (permission: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        const user = req.user;

        if (!user) {
            return sendErrorResponse(req, res, 401, 'Unauthorized');
        }

        // Broadcasts require a stored admin role or an explicit grant, never a fallback role or wildcard.
        if (permission === NOTIFICATIONS_MANAGE) {
            if (canManageNotifications(req.admin)) return next();
            return sendErrorResponse(req, res, 403, 'Forbidden');
        }

        // Super Admin has all permissions
        if (isSuperAdminRole(user.role)) {
            return next();
        }

        const normalizedPermission = normalizeAdminPermission(permission);
        const permissions = Array.isArray(user.permissions) ? user.permissions : [];

        const hasPermission =
            permissions.includes(normalizedPermission) ||
            permissions.includes(permission) ||
            permissions.includes('*') ||
            permissions.includes('all') ||
            roleGrantsPermission(user.role, normalizedPermission);

        if (!hasPermission) {
            return sendErrorResponse(req, res, 403, 'Forbidden', {
                details: { message: `Permission denied: ${normalizedPermission} required` }
            });
        }

        next();
    };
};

export const requireMutationPermission = (permission: string) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
            return adminMutationLimiter(req, res, () => {
                requirePermission(permission)(req, res, next);
            });
        }
        return next();
    };
};
