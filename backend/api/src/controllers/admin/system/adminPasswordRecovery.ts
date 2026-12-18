import { Request, Response } from 'express';
import { findAdminByEmailForAuth, findAdminByResetToken, saveAdmin } from '@esparex/core';
import { logger } from '@esparex/core';
import { getAdminAppUrl } from '@esparex/core';
import { sendSuccessResponse, sendAdminError } from '../../../utils/adminBaseController';
import crypto from 'crypto';
import { emailService, renderPasswordResetEmail } from '@esparex/core/domains/notifications';
import { logAdminAction } from '../../../utils/adminLogger';
import { getSingleParam } from '../../../utils/requestParams';
import { revokeAdminSessionsForAdmin } from '@esparex/core/domains/identity';

/**
 * Initiate password reset via email
 */
export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const forgotBody = req.body as { email?: unknown };
        const rawEmail = forgotBody.email;
        const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
        if (!email) {
            return sendSuccessResponse(res, { message: 'If that email exists, a reset link has been sent.' });
        }

        const admin = await findAdminByEmailForAuth(email);

        if (!admin) {
            // 🛡️ SECURITY: Don't reveal if user exists
            return sendSuccessResponse(res, { message: 'If that email exists, a reset link has been sent.' });
        }

        // Generate token
        const resetToken = crypto.randomBytes(20).toString('hex');

        // Hash and save to DB
        admin.resetPasswordToken = crypto
            .createHash('sha256')
            .update(resetToken)
            .digest('hex');

        // Expire in 10 minutes
        admin.resetPasswordExpire = new Date(Date.now() + 10 * 60 * 1000);

        await saveAdmin(admin);

        // Create reset URL
        const resetUrl = `${getAdminAppUrl()}/admin/reset-password/${resetToken}`;
        const message = renderPasswordResetEmail({ resetUrl, expiryMinutes: 10 });

        const sent = await emailService.sendEmail(
            admin.email,
            'Esparex Admin Password Reset',
            message
        );

        if (!sent) {
            admin.resetPasswordToken = undefined;
            admin.resetPasswordExpire = undefined;
            await saveAdmin(admin);
            logger.warn('[AdminAuth] Password reset email failed to send', { email: admin.email });
            return sendSuccessResponse(res, { message: 'If that email exists, a reset link has been sent.' });
        }

        sendSuccessResponse(res, { message: 'If that email exists, a reset link has been sent.' });

    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};

/**
 * Complete password reset with token
 */
export const resetPassword = async (req: Request, res: Response) => {
    try {
        const token = getSingleParam(req, res, 'token', { error: 'Invalid reset token' });
        if (!token) return;
        const { password } = req.body as { password?: unknown };

        if (!password || typeof password !== 'string') return sendAdminError(req, res, 'Password is required', 400);

        // 🛡️ SECURITY: Password strength check
        if (password.length < 8) {
            return sendAdminError(req, res, 'Password must be at least 8 characters long', 400);
        }
        if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
            return sendAdminError(req, res, 'Password must contain at least one uppercase letter, one lowercase letter, and one number', 400);
        }

        // Hash token to compare
        const resetPasswordToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const admin = await findAdminByResetToken(resetPasswordToken);

        if (!admin) {
            return sendAdminError(req, res, 'Invalid or expired token', 400);
        }

        // Model pre-save hook hashes password; setting plaintext here avoids double-hashing.
        admin.password = password;

        admin.resetPasswordToken = undefined;
        admin.resetPasswordExpire = undefined;

        await saveAdmin(admin);
        await revokeAdminSessionsForAdmin(admin._id.toString());

        await logAdminAction({ req, action: 'RESET_PASSWORD', targetType: 'Admin', targetId: admin._id.toString(), metadata: { email: admin.email }});

        sendSuccessResponse(res, { message: 'Password updated successfully' });

    } catch (error: unknown) {
        sendAdminError(req, res, error);
    }
};
