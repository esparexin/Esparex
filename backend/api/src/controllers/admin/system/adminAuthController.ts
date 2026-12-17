import { Request, Response } from 'express';
import type { IAdmin } from '@esparex/core';
import { findAdminForLogin, updateAdminLastLogin, recordFailedAdminLogin, seedAdmin } from '@esparex/core';
import { getSystemConfigDoc } from '@esparex/core';
import { normalizeRole } from '@esparex/core';
import { getAdminCookieOptions } from '@esparex/core';
import { logger } from '@esparex/core';
import { sendSuccessResponse, sendAdminError } from '../../../utils/adminBaseController';
import speakeasy from 'speakeasy';
import { logAdminAction } from '../../../utils/adminLogger';
import { comparePassword, generateAdminToken, verifyAdminToken } from '@esparex/core';
import { USER_STATUS } from "@esparex/contracts";
import { createAdminSession, getAdminSessionTtlMs } from '@esparex/core/domains/identity';

export { forgotPassword, resetPassword } from './adminPasswordRecovery';
export { adminLogout, getMe } from './adminSessionController';
const normalizeIp = (value: string) => value.replace(/^::ffff:/, '').trim();

/**
 * Admin login with optional 2FA
 */
export const adminLogin = async (req: Request, res: Response) => {
    try {
        const loginBody = req.body as { email?: unknown; password?: unknown; twoFactorCode?: unknown };
        const rawEmail = loginBody.email;
        const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
        const password = typeof loginBody.password === 'string' ? loginBody.password : '';
        const twoFactorCode = typeof loginBody.twoFactorCode === 'string' ? loginBody.twoFactorCode : undefined;
        if (!email || !password) return sendAdminError(req, res, 'Email and password are required', 400);

        // 🛡️ GOVERNANCE: Ensure default admin exists in local dev environments
        await seedAdmin(email);

        // 🛡️ SECURITY AUDIT: Load dynamic security settings
        const systemConfig = await getSystemConfigDoc();
        const requestIp = normalizeIp(
            ((req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim())
            || req.socket.remoteAddress
            || req.ip
            || ''
        );
        const ipWhitelist = Array.isArray(systemConfig?.security?.ipWhitelist)
            ? systemConfig.security.ipWhitelist.map((value: unknown) => normalizeIp(String(value))).filter(Boolean)
            : [];
        if (ipWhitelist.length > 0 && requestIp && !ipWhitelist.includes(requestIp)) {
            logger.warn('Admin login blocked by system-config IP allowlist', { email, ip: requestIp });
            return sendAdminError(req, res, 'Sign-in is not allowed from this IP address', 403);
        }

        const admin = await findAdminForLogin(email);
        if (!admin) {
            logger.warn('Admin login failed: Account not found in database', { email, ip: req.ip });
            // 🛡️ SECURITY: Prevent user enumeration by returning generic error
            return sendAdminError(req, res, 'Invalid email or password', 401);
        }

        // 🛡️ SECURITY: Account Lockout Guard
        const adminDoc = admin as typeof admin & { lockUntil?: Date | null; failedLoginAttempts?: number };
        if (adminDoc.lockUntil && new Date(adminDoc.lockUntil).getTime() > Date.now()) {
            const remainingMinutes = Math.max(1, Math.ceil((new Date(adminDoc.lockUntil).getTime() - Date.now()) / (60 * 1000)));
            logger.warn('Admin login blocked: Account is temporarily locked', {
                email,
                lockUntil: adminDoc.lockUntil,
                ip: req.ip,
            });
            return sendAdminError(
                req,
                res,
                `Account is temporarily locked due to multiple failed login attempts. Please try again in ${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}.`,
                429
            );
        }

        if (admin.status !== USER_STATUS.LIVE) {
            logger.warn('Admin login failed: Account status not LIVE', {
                email,
                status: admin.status,
                ip: req.ip
            });
            // 🛡️ SECURITY: Prevent user enumeration by returning generic error
            return sendAdminError(req, res, 'Invalid email or password', 401);
        }

        const isMatch = admin.password ? await comparePassword(password, admin.password) : false;
        const adminRecord = admin as
            (typeof admin & { twoFactorEnabled?: boolean; twoFactorSecret?: string });
        if (!isMatch) {
            logger.warn('Admin login failed: Password mismatch', { email, ip: req.ip });
            await recordFailedAdminLogin(admin._id);
            // 🛡️ SECURITY: Prevent user enumeration by returning generic error
            return sendAdminError(req, res, 'Invalid email or password', 401);
        }

        // Use updateOne to bypass pre-save hooks — avoids accidental bcrypt re-hash
        // when +password / +twoFactorSecret were explicitly selected on this doc.
        await updateAdminLastLogin(admin._id);

        const adminData = admin.toObject({ virtuals: true }) as Partial<IAdmin>;
        if (adminData.role) {
            adminData.role = normalizeRole(adminData.role);
        }
        delete (adminData as Record<string, unknown>).password;
        delete (adminData as Record<string, unknown>).twoFactorSecret;
        const adminDataWithId = adminData as Partial<IAdmin> & {
            _id?: { toString: () => string } | string;
            id?: string;
        };

        // 🔐 2FA VERIFICATION
        if (adminRecord?.twoFactorEnabled) {
            if (!twoFactorCode) {
                return sendAdminError(req, res, {
                    message: '2FA code required',
                    code: 'ADMIN_2FA_REQUIRED',
                    details: { requires2FA: true }
                }, 403);
            }

            // Verify 2FA code
            const verified = speakeasy.totp.verify({
                secret: adminRecord.twoFactorSecret || '',
                encoding: 'base32',
                token: twoFactorCode,
                window: 2 // Allow 2 time steps for clock drift
            });

            if (!verified) {
                return sendAdminError(req, res, 'Invalid 2FA code', 401);
            }
        }

        const tokenId = adminDataWithId._id || adminDataWithId.id;
        if (!tokenId) {
            return sendAdminError(req, res, 'Invalid admin payload', 500);
        }

        // Use standardized token generation
        const token = generateAdminToken({ id: tokenId, role: adminData.role || 'admin' });

        // 🔒 UNIFIED SESSION COOKIE
        const cookieOptions = getAdminCookieOptions(await getAdminSessionTtlMs());
        res.cookie('admin_token', token, cookieOptions);

        // Also clear legacy cookie just in case
        res.clearCookie('admin_access_token');

        const decodedToken = verifyAdminToken(token) as { jti?: string } | null;
        await createAdminSession({
            adminId: String(tokenId),
            token,
            tokenId: decodedToken?.jti,
            ip: (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || '',
            device: req.headers['user-agent'] || ''
        });

        await logAdminAction({
            req,
            action: 'LOGIN',
            targetType: 'Admin',
            targetId: String(tokenId),
            metadata: { email: admin.email, role: adminData.role || 'admin' },
            actorIdOverride: String(tokenId)
        });

        sendSuccessResponse(res, {
            accessToken: token, // Frontend expects this in response body too
            admin: {
                ...adminData,
                id: typeof adminDataWithId._id === 'string'
                    ? adminDataWithId._id
                    : adminDataWithId._id?.toString() || adminDataWithId.id,
                name: `${adminData.firstName} ${adminData.lastName}`.trim(),
                mobile: "",
                twoFactorEnabled: adminRecord?.twoFactorEnabled || false
            }
        });

    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};
