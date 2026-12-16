import Otp from '../../../../models/Otp';
import logger from '../../../../utils/logger';
import { generateSecureOtp } from '../../../../utils/otpGenerator';
import { hashOtp } from '../../../../utils/otpSecurity';
import { env } from '../../../../config/env';
import { OtpProvider } from '@esparex/contracts';
import { canonicalizeToIndian, getMobileVariants, normalizeTo10Digits } from '../../../../utils/phoneUtils';
import { type SendOtpResult, type VerifyOtpResult, OTP_EXPIRY_SECONDS, OTP_RESEND_COOLDOWN_SECONDS, OTP_MAX_RESEND_ATTEMPTS, createFailure, findUserByMobile, getUserAuthFailure } from './authOtpHelpers';
import { dispatchOtpWhatsApp, retryOtpWhatsApp } from './authSmsDispatcher';
import { verifyLoginOtp } from './LoginVerification';

export type { SendOtpResult, VerifyOtpResult };

/**
 * Centralized Authentication Service
 * Handles User Login, OTP Management, and Token Generation.
 */
export class AuthService {

    static async cancelOtpSession(mobile: string): Promise<{ success: true }> {
        const mobileDigits = normalizeTo10Digits(mobile);
        const mobileVariants = getMobileVariants(mobileDigits);

        await Otp.deleteMany({ mobile: { $in: mobileVariants } });
        logger.info('OTP session invalidated', { phone: mobileDigits.slice(-4) });

        return { success: true };
    }

    static async sendLoginOtp(mobile: string): Promise<SendOtpResult> {
        const canonicalMobile = canonicalizeToIndian(mobile);
        const mobileDigits = normalizeTo10Digits(mobile);
        const mobileVariants = getMobileVariants(mobileDigits);
        const now = new Date();

        const [user, existingOtp] = await Promise.all([
            findUserByMobile(mobileDigits),
            Otp.findOne({ mobile: { $in: mobileVariants } }).sort({ createdAt: -1 })
        ]);

        const effectiveUser = user?.status === 'deleted' ? null : user;
        const userFailure = getUserAuthFailure(effectiveUser, now);
        if (userFailure) {
            return userFailure;
        }

        if (effectiveUser && (effectiveUser.failedLoginAttempts || effectiveUser.lockUntil)) {
            effectiveUser.failedLoginAttempts = 0;
            effectiveUser.lockUntil = undefined;
            await effectiveUser.save();
        }

        // Check if there is an active OTP session eligible for resend
        if (existingOtp && existingOtp.expiresAt > now) {
            const lastSentTime = existingOtp.lastSentAt
                ? existingOtp.lastSentAt.getTime()
                : existingOtp.createdAt.getTime();
            const elapsedMs = now.getTime() - lastSentTime;
            const cooldownMs = OTP_RESEND_COOLDOWN_SECONDS * 1000;

            if (elapsedMs < cooldownMs) {
                const remainingSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
                return createFailure(429, `Please wait ${remainingSeconds} seconds before requesting another OTP.`, {
                    code: 'OTP_RESEND_COOLDOWN'
                });
            }

            if (existingOtp.resendAttempts >= OTP_MAX_RESEND_ATTEMPTS) {
                return createFailure(429, 'Maximum resend attempts reached. Please try again later.', {
                    code: 'OTP_RESEND_LIMIT_REACHED'
                });
            }

            // Perform WhatsApp OTP resend
            existingOtp.resendAttempts += 1;
            existingOtp.lastSentAt = now;

            if (env.OTP_PROVIDER === OtpProvider.MSG91) {
                const retryResult = await retryOtpWhatsApp(canonicalMobile, existingOtp.reqId);
                if (!retryResult.success) {
                    return createFailure(502, retryResult.error || 'Failed to deliver OTP via WhatsApp. Please try again.', {
                        code: retryResult.providerCode || 'OTP_DELIVERY_FAILED',
                        providerStatus: retryResult.providerStatus
                    });
                }
                if (retryResult.reqId && retryResult.reqId !== existingOtp.reqId) {
                    existingOtp.reqId = retryResult.reqId;
                }
            }

            await existingOtp.save();
            logger.info('WhatsApp OTP resent for login', {
                phone: canonicalMobile.slice(-4),
                resendAttempts: existingOtp.resendAttempts
            });

            return {
                success: true,
                isNewUser: !effectiveUser,
                otpExpiresIn: Math.max(0, Math.floor((existingOtp.expiresAt.getTime() - now.getTime()) / 1000)),
                name: effectiveUser?.name || undefined
            };
        }

        // New OTP session
        const expiresAt = new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000);
        let reqId: string | undefined;

        let otpHash: string | undefined;

        if (env.OTP_PROVIDER === OtpProvider.MSG91) {
            const dispatchResult = await dispatchOtpWhatsApp(canonicalMobile);
            if (!dispatchResult.success) {
                return createFailure(502, dispatchResult.error || 'Failed to deliver OTP via WhatsApp. Please try again.', {
                    code: dispatchResult.providerCode || 'OTP_DELIVERY_FAILED',
                    providerStatus: dispatchResult.providerStatus
                });
            }
            reqId = dispatchResult.reqId;
        } else {
            const otpValue = generateSecureOtp();
            otpHash = hashOtp(otpValue);
        }

        await Otp.deleteMany({ mobile: { $in: mobileVariants } });
        await Otp.create({
            mobile: canonicalMobile,
            otpHash,
            reqId,
            channel: 'whatsapp',
            attempts: 0,
            resendAttempts: 0,
            lastSentAt: now,
            expiresAt,
            createdAt: now
        });

        logger.info('WhatsApp OTP generated for login', { phone: canonicalMobile.slice(-4) });

        return {
            success: true,
            isNewUser: !effectiveUser,
            otpExpiresIn: OTP_EXPIRY_SECONDS,
            name: effectiveUser?.name || undefined
        };
    }

    static async verifyLoginOtp(mobile: string, otp: string, name?: string): Promise<VerifyOtpResult> {
        return verifyLoginOtp(mobile, otp, name);
    }
}
