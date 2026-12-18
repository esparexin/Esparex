import Otp from '../../../../models/Otp';
import logger from '../../../../utils/logger';
import { generateSecureOtp } from '../../../../utils/otpGenerator';
import { hashOtp } from '../../../../utils/otpSecurity';
import { env } from '../../../../config/env';
import { OtpProvider } from '@esparex/contracts';
import { canonicalizeToIndian, getMobileVariants, normalizeTo10Digits } from '../../../../utils/phoneUtils';
import { type SendOtpResult, type VerifyOtpResult, OTP_EXPIRY_SECONDS, OTP_RESEND_COOLDOWN_SECONDS, OTP_MAX_RESEND_ATTEMPTS, createFailure, findUserByMobile, getUserAuthFailure } from './authOtpHelpers';
import { dispatchOtpWhatsApp } from './metaWhatsApp';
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
        return withOtpLock(mobile, () => AuthService.issueLoginOtp(mobile));
    }

    private static async issueLoginOtp(mobile: string): Promise<SendOtpResult> {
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

        // An expired lock starts a new attempt window. Resends must not reset failures.
        if (effectiveUser?.lockUntil && effectiveUser.lockUntil <= now) {
            effectiveUser.failedLoginAttempts = 0;
            effectiveUser.lockUntil = undefined;
            await effectiveUser.save();
        }

        const active = existingOtp && existingOtp.expiresAt > now && existingOtp.otpHash ? existingOtp : null;
        if (active) {
            const lastSentTime = active.lastSentAt
                ? active.lastSentAt.getTime()
                : active.createdAt.getTime();
            const elapsedMs = now.getTime() - lastSentTime;
            const cooldownMs = OTP_RESEND_COOLDOWN_SECONDS * 1000;

            if (elapsedMs < cooldownMs) {
                const remainingSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
                return createFailure(429, `Please wait ${remainingSeconds} seconds before requesting another OTP.`, {
                    code: 'OTP_RESEND_COOLDOWN'
                });
            }

            if (active.resendAttempts >= OTP_MAX_RESEND_ATTEMPTS) {
                return createFailure(429, 'Maximum resend attempts reached. Please try again later.', {
                    code: 'OTP_RESEND_LIMIT_REACHED'
                });
            }
        }

        const otp = generateSecureOtp();
        const otpHash = hashOtp(otp);
        if (env.OTP_PROVIDER === OtpProvider.META) {
            const failure = await dispatchOtpWhatsApp({ mobile: canonicalMobile, otp });
            if (failure) return failure;
        }

        const sentAt = new Date();
        const session = {
            otpHash,
            lastSentAt: sentAt,
            expiresAt: new Date(sentAt.getTime() + OTP_EXPIRY_SECONDS * 1000),
        };
        if (active) {
            Object.assign(active, session);
            active.resendAttempts += 1;
            await active.save();
        } else {
            await Otp.deleteMany({ mobile: { $in: mobileVariants } });
            await Otp.create({
                ...session,
                mobile: canonicalMobile,
                channel: 'whatsapp',
                attempts: 0,
                resendAttempts: 0,
                createdAt: sentAt,
            });
        }

        return {
            success: true,
            isNewUser: !effectiveUser,
            otpExpiresIn: OTP_EXPIRY_SECONDS,
            name: effectiveUser?.name || undefined
        };
    }

    static async verifyLoginOtp(mobile: string, otp: string, name?: string): Promise<VerifyOtpResult> {
        return withOtpLock(mobile, () => verifyLoginOtp(mobile, otp, name));
    }
}

// Serialize concurrent sends and guesses across API replicas without logging a phone number.
async function withOtpLock<T extends SendOtpResult | VerifyOtpResult>(mobile: string, run: () => Promise<T>) {
    if (env.NODE_ENV !== 'production') return run();
    const { runWithDistributedJobLock } = await import('../../../../utils/distributedJobLock');
    const key = hashOtp('login:' + canonicalizeToIndian(mobile));
    const result = await runWithDistributedJobLock('login_otp', {
        lockKey: 'lock:login_otp:' + key,
        ttlMs: OTP_RESEND_COOLDOWN_SECONDS * 1000,
        failOpen: false,
    }, run);
    return result ?? createFailure(429, 'Please retry shortly.', { code: 'OTP_RESEND_COOLDOWN' });
}
