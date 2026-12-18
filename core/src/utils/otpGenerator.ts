import { randomInt } from 'crypto';
import { OtpProvider } from '@esparex/contracts';
import { env } from '../config/env';

/**
 * Generate a cryptographically secure 6-digit OTP.
 * Uses Node.js crypto.randomInt which is CSPRNG.
 */
export const generateSecureOtp = (): string => {
    if (env.NODE_ENV !== 'production' && env.OTP_PROVIDER === OtpProvider.TEST) {
        return env.DEV_STATIC_OTP;
    }

    return randomInt(100000, 1000000).toString();
};
