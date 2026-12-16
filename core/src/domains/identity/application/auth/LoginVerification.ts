import Otp from '../../../../models/Otp';
import Business from '../../../../models/Business';
import { generateToken } from './auth';
import { serializeDoc } from '../../../../utils/serialize';
import logger from '../../../../utils/logger';
import { normalizeBusinessStatus } from '../../../../utils/businessStatus';
import { verifyOtpHash } from '../../../../utils/otpSecurity';
import { env } from '../../../../config/env';
import { OtpProvider } from '@esparex/contracts';
import { getMobileVariants, normalizeTo10Digits } from '../../../../utils/phoneUtils';
import { recordOtpAbuseSignal } from '../../../../utils/securityMonitoring';
import { type VerifyOtpResult, OTP_MAX_ATTEMPTS, isLocalOtpLockBypass, isStaticOtpBypassMatch, createFailure, findUserByMobile, lockUserForOtpAbuse, getUserAuthFailure, handleOtpAttemptFailure } from './authOtpHelpers';
import { verifyOtpWithProvider } from './authSmsDispatcher';
import { provisionNewUser } from './authRegistrationHelper';

export async function verifyLoginOtp(mobile: string, otp: string, name?: string): Promise<VerifyOtpResult> {
    const mobileDigits = normalizeTo10Digits(mobile);
    const mobileVariants = getMobileVariants(mobileDigits);
    const now = new Date();
    const normalizedName = name?.trim();

    const [userFromMobile, otpRecord] = await Promise.all([
        findUserByMobile(mobileDigits),
        Otp.findOne({ mobile: { $in: mobileVariants } }).sort({ createdAt: -1 })
    ]);

    const userFailure = getUserAuthFailure(userFromMobile, now);
    if (userFailure) {
        return userFailure;
    }

    const staticOtpAccepted = isStaticOtpBypassMatch(otp);
    if (staticOtpAccepted) {
        logger.info('Static OTP bypass: accepting configured static code before stored OTP validation');
        await Otp.deleteMany({ mobile: { $in: mobileVariants } });
    }

    if (staticOtpAccepted) {
        // Bypass validation and proceed
    } else if (!otpRecord) {
        recordOtpAbuseSignal({
            mobileSuffix: mobileDigits.slice(-4).padStart(4, '*'),
            reason: 'invalid_otp',
            userId: userFromMobile?._id ? String(userFromMobile._id) : undefined,
        });
        return createFailure(400, 'Invalid or already used OTP. Please request a new code.', { code: 'OTP_ALREADY_USED' });
    } else {
        if (otpRecord.expiresAt < now) {
            const isDefaultOtp = isStaticOtpBypassMatch(otp);

            if (!isDefaultOtp) {
                await Otp.deleteOne({ _id: otpRecord._id });
                return createFailure(400, 'OTP expired', {
                    code: 'OTP_EXPIRED'
                });
            }
            logger.info('OTP grace: allowing verification of expired record for default OTP');
        }

        if (!isLocalOtpLockBypass && otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
            return await handleOtpAttemptFailure(mobileDigits, userFromMobile, now);
        }

        let isOtpValid = false;

        if (env.OTP_PROVIDER === OtpProvider.MSG91 && otpRecord.reqId) {
            const providerResult = await verifyOtpWithProvider(otpRecord.reqId, otp);
            if (providerResult.isExpired) {
                await Otp.deleteOne({ _id: otpRecord._id });
                return createFailure(400, 'OTP expired', {
                    code: 'OTP_EXPIRED'
                });
            }
            if (!providerResult.success && !providerResult.isInvalid) {
                return createFailure(502, providerResult.error || 'Server-side OTP verification failed. Please try again.', {
                    code: providerResult.providerCode || 'OTP_VERIFICATION_FAILED',
                    providerStatus: providerResult.providerStatus
                });
            }
            isOtpValid = providerResult.success;
        } else {
            isOtpValid = verifyOtpHash(otp, otpRecord.otpHash || '');
        }

        if (!isOtpValid) {
            otpRecord.attempts += 1;
            let userLockedUntil: Date | null = null;
            recordOtpAbuseSignal({
                mobileSuffix: mobileDigits.slice(-4).padStart(4, '*'),
                reason: 'invalid_otp',
                userId: userFromMobile?._id ? String(userFromMobile._id) : undefined,
            });

            if (userFromMobile) {
                userFromMobile.failedLoginAttempts = (userFromMobile.failedLoginAttempts || 0) + 1;

                if (!isLocalOtpLockBypass && userFromMobile.failedLoginAttempts >= OTP_MAX_ATTEMPTS) {
                    userLockedUntil = await lockUserForOtpAbuse(userFromMobile, now);
                }

                if (!userLockedUntil) {
                    await userFromMobile.save();
                }
            }

            if (userLockedUntil) {
                await Otp.deleteMany({ mobile: { $in: mobileVariants } });
                return createFailure(423, 'Too many invalid OTP attempts. Account locked temporarily.', {
                    code: 'OTP_LOCKED',
                    lockUntil: userLockedUntil.toISOString()
                });
            }

            if (!isLocalOtpLockBypass && otpRecord.attempts >= OTP_MAX_ATTEMPTS) {
                return await handleOtpAttemptFailure(mobileDigits, userFromMobile, now);
            }

            await otpRecord.save();

            return createFailure(400, 'Invalid OTP', {
                code: 'OTP_INVALID',
                attemptsLeft: Math.max(0, OTP_MAX_ATTEMPTS - otpRecord.attempts)
            });
        }

        await Otp.deleteMany({ mobile: { $in: mobileVariants } });
    }

    let user = (userFromMobile?.status === 'deleted') ? null : userFromMobile;

    if (!user) {
        if (!normalizedName) {
            return createFailure(400, 'Name is required for new user registration.', {
                code: 'NAME_REQUIRED'
            });
        }

        user = await provisionNewUser(mobile, normalizedName, now);
    } else {
        if (!user.isPhoneVerified) user.isPhoneVerified = true;
        if (!user.isVerified) user.isVerified = true;
        user.lastLoginAt = now;
        user.failedLoginAttempts = 0;
        user.lockUntil = undefined;
        await user.save();
    }

    const verifiedUserFailure = getUserAuthFailure(user, now);
    if (verifiedUserFailure) {
        return verifiedUserFailure;
    }

    const business = await Business.findOne({ userId: user._id });
    let businessStatus: 'none' | 'pending' | 'live' | 'rejected' | 'suspended' = 'none';
    let businessId: string | undefined;

    if (business) {
        businessId = business._id.toString();
        const normalizedStatus = normalizeBusinessStatus(business.status);
        businessStatus =
            normalizedStatus === 'live' ? 'live'
                : normalizedStatus === 'pending' ? 'pending'
                    : normalizedStatus === 'rejected' ? 'rejected'
                        : normalizedStatus === 'suspended' ? 'suspended'
                            : 'none';
    }

    const token = generateToken({ id: user._id, role: user.role, tokenVersion: user.tokenVersion ?? 0 });
    const rawUser: unknown = serializeDoc(user);
    const serializedUser = rawUser as Record<string, unknown>;

    return {
        success: true,
        user: {
            ...serializedUser,
            businessId,
            businessStatus,
            accessToken: token
        },
        token
    };
}
