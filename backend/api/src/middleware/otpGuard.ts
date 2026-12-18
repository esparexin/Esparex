/**
 * OTP Configuration Guard & Validator
 * 
 * Enforces OTP provider configuration at startup and runtime.
 * Prevents login failures due to misconfigured WhatsApp credentials.
 * 
 * @module middleware/otpGuard
 */

import { Request, Response, NextFunction } from 'express';
import { OtpProvider } from '@esparex/contracts';
import { logger } from '@esparex/core';
import { bootstrapLogger } from '@esparex/core';

interface OtpGuardConfig {
    isProduction: boolean;
    accessToken?: string;
    phoneNumberId?: string;
    languageCode?: string;
    otpProvider: OtpProvider;
}

/**
 * OTP Guard State - populated at startup
 */
const otpGuardState: {
    isConfigured: boolean;
    warnings: string[];
    isSafeToProceed: boolean;
} = {
    isConfigured: false,
    warnings: [],
    isSafeToProceed: false
};

/**
 * Validate OTP provider configuration at startup
 * Called once during application bootstrap
 * 
 * @param config - OTP configuration from environment
 * @throws {Error} If critical OTP requirements not met in production
 */
export function validateOtpConfiguration(config: OtpGuardConfig): void {
    const { isProduction, otpProvider, accessToken, phoneNumberId, languageCode } = config;
    otpGuardState.warnings = [];
    otpGuardState.isConfigured = false;
    otpGuardState.isSafeToProceed = false;

    if (isProduction && otpProvider !== OtpProvider.META) {
        throw new Error('Non-Meta OTP provider prohibited in production');
    }
    if (otpProvider === OtpProvider.META) {
        const invalid = [];
        if (!accessToken || /\s/.test(accessToken)) invalid.push('META_WHATSAPP_ACCESS_TOKEN');
        if (!phoneNumberId || !/^\d+$/.test(phoneNumberId)) invalid.push('META_WHATSAPP_PHONE_NUMBER_ID');
        if (!languageCode || !/^en(?:_[A-Z]{2})?$/.test(languageCode)) invalid.push('META_WHATSAPP_LANGUAGE_CODE');
        if (invalid.length) throw new Error('Missing or invalid ' + invalid.join(', '));
    }
    otpGuardState.isConfigured = true;
    otpGuardState.isSafeToProceed = true;
    bootstrapLogger.info('OTP configuration validated');
}

/**
 * Middleware: Runtime OTP configuration check
 * Validates that OTP is safe to use before processing login requests
 * 
 * Can be applied to sensitive OTP routes to ensure configuration is valid
 */
export function otpConfigurationCheck(req: Request, res: Response, next: NextFunction): void {
    if (!otpGuardState.isConfigured) {
        logger.error('OTP system not properly configured at startup', {
            endpoint: req.path,
            method: req.method
        });
        res.status(503).json({
            success: false,
            error: 'OTP authentication service temporarily unavailable',
            code: 'OTP_SERVICE_UNAVAILABLE'
        });
        return;
    }

    if (!otpGuardState.isSafeToProceed) {
        logger.error('OTP system validation failed; refusing to process OTP requests', {
            endpoint: req.path,
            method: req.method,
            warnings: otpGuardState.warnings
        });
        res.status(503).json({
            success: false,
            error: 'OTP authentication service is not properly configured',
            code: 'OTP_MISCONFIGURED'
        });
        return;
    }

    next();
}

/**
 * Get current OTP guard state (for debugging/monitoring)
 */
export function getOtpGuardState() {
    return { ...otpGuardState };
}

/**
 * Health check endpoint for OTP system
 */
export function otpHealthCheck(): {
    status: 'healthy' | 'warning' | 'critical';
    isConfigured: boolean;
    isSafeToProceed: boolean;
    warnings: string[];
} {
    if (!otpGuardState.isSafeToProceed) {
        return {
            status: 'critical',
            isConfigured: otpGuardState.isConfigured,
            isSafeToProceed: otpGuardState.isSafeToProceed,
            warnings: otpGuardState.warnings
        };
    }

    if (otpGuardState.warnings.length > 0) {
        return {
            status: 'warning',
            isConfigured: otpGuardState.isConfigured,
            isSafeToProceed: otpGuardState.isSafeToProceed,
            warnings: otpGuardState.warnings
        };
    }

    return {
        status: 'healthy',
        isConfigured: otpGuardState.isConfigured,
        isSafeToProceed: otpGuardState.isSafeToProceed,
        warnings: []
    };
}
